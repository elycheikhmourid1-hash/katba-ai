import { cookies } from "next/headers";
import crypto from "node:crypto";
import { COOKIE_PRO, stripeEnabled, readSid, getEntitlement, addUse, summary } from "../../../lib/stripe";

export const runtime = "nodejs";
export const maxDuration = 60;

const FREE_USES = parseInt(process.env.FREE_USES || "3", 10);
const SECRET = process.env.USAGE_SECRET || "katba-dev-secret";
const COOKIE = "katba_u";

// Best-effort per-instance IP throttle to protect free AI credits
const ipHits = new Map();
function ipAllowed(ip) {
  const now = Date.now();
  const day = 24 * 3600 * 1000;
  const rec = ipHits.get(ip) || { n: 0, t: now };
  if (now - rec.t > day) { rec.n = 0; rec.t = now; }
  rec.n += 1;
  ipHits.set(ip, rec);
  return rec.n <= FREE_USES * 3;
}

function sign(v) {
  return crypto.createHmac("sha256", SECRET).update(String(v)).digest("hex").slice(0, 16);
}
function readCount(raw) {
  if (!raw) return 0;
  const [n, s] = raw.split(".");
  return s === sign(n) ? parseInt(n, 10) || 0 : FREE_USES; // tampered => treat as exhausted
}

// Remove stray CJK characters that models occasionally leak into Arabic output
function cleanDeep(v) {
  if (typeof v === "string") return v.replace(/[\u0400-\u04ff\u0590-\u05ff\u0900-\u097f\u0e00-\u0e7f\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]/g, "").replace(/ {2,}/g, " ").trim();
  if (Array.isArray(v)) return v.map(cleanDeep);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, cleanDeep(x)]));
  return v;
}

function parseJson(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < 0) throw new Error("no json");
  return JSON.parse(text.slice(start, end + 1));
}

export async function POST(req) {
  let input;
  try { input = await req.json(); } catch { return Response.json({ error: "طلب غير صالح" }, { status: 400 }); }
  if (!input?.name || String(input.name).trim().length < 2) {
    return Response.json({ error: "اكتب اسم المنتج أولاً" }, { status: 400 });
  }
  for (const k of ["name", "category", "features", "audience", "price"]) {
    if (input[k]) input[k] = String(input[k]).slice(0, k === "features" ? 1200 : 200);
  }

  const jar = await cookies();
  const used = readCount(jar.get(COOKIE)?.value);
  const paymentUrl = process.env.PAYMENT_URL || "";
  const paymentUrlPro = process.env.PAYMENT_URL_PRO || "";

  // Paid customers: verified server-side against Stripe (usage counter lives in Stripe customer metadata)
  let ent = null;
  if (stripeEnabled()) {
    const sid = readSid(jar.get(COOKIE_PRO)?.value);
    if (sid) { try { ent = await getEntitlement(sid); } catch (e) { console.error("entitlement check failed:", e?.message); } }
  }
  if (ent && ent.used >= ent.limit) {
    return Response.json({ error: "quota", plan: ent.plan, planName: ent.planName, limit: ent.limit, paymentUrl, paymentUrlPro }, { status: 402 });
  }
  if (!ent) {
    if (used >= FREE_USES) {
      return Response.json({ error: "limit", paymentUrl, paymentUrlPro, used, free: FREE_USES }, { status: 402 });
    }
    const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
    if (!ipAllowed(ip)) {
      return Response.json({ error: "limit", paymentUrl, paymentUrlPro, used: FREE_USES, free: FREE_USES }, { status: 402 });
    }
  }

  let result;
  let mode = "ai";
  const geminiKey = process.env.GEMINI_API_KEY;
  const models = (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.5-flash").split(",").map((s) => s.trim()).filter(Boolean);
  try {
    if (!geminiKey) throw new Error("GEMINI_API_KEY missing");
    let text = "";
    let lastErr = "";
    const t0 = Date.now();
    for (const model of models) {
      for (let attempt = 0; attempt < 3 && !text; attempt++) {
        if (Date.now() - t0 > 38000) break;
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey },
            signal: AbortSignal.timeout(12000),
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: buildPrompt(input) }] }],
              generationConfig: { temperature: 0.8, maxOutputTokens: 2048, responseMimeType: "application/json" },
            }),
          }
        ).catch((e) => ({ ok: false, status: 0, json: async () => ({ error: { message: e?.name || "network" } }) }));
        if (!resp.ok) {
          const err = await resp.json().catch(() => ({}));
          lastErr += ` | ${model}: HTTP ${resp.status} ${err?.error?.message || ""}`.slice(0, 160);
          if ([0, 429, 500, 503].includes(resp.status) && attempt < 2) { await new Promise((ok) => setTimeout(ok, 1200 * (attempt + 1))); continue; }
          break;
        }
        const data = await resp.json();
        text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
        if (text) { mode = `ai:${model}`; break; }
        lastErr += ` | ${model}: empty`;
        break;
      }
      if (text) break;
    }
    if (!text) throw new Error(lastErr || "no output");
    result = cleanDeep(parseJson(text));
  } catch (e) {
    console.error("Gemini generation failed, falling back to demo:", e?.message);
    result = demoGenerate(input);
    mode = "demo";
  }

  if (ent) {
    // Only consume paid credit when real AI output was produced
    if (mode !== "demo") { try { await addUse(ent); ent.used += 1; } catch (e) { console.error("addUse failed:", e?.message); } }
    return Response.json({ result, mode, pro: summary(ent), paymentUrl, paymentUrlPro });
  }
  // Don't burn a free use when we had to fall back to the offline demo template
  if (mode === "demo") return Response.json({ result, mode, used, free: FREE_USES, paymentUrl, paymentUrlPro });
  const next = used + 1;
  jar.set(COOKIE, `${next}.${sign(next)}`, {
    httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  return Response.json({ result, mode, used: next, free: FREE_USES, paymentUrl, paymentUrlPro });
}

// ---- prompt builder ----
const PLATFORMS = {
  salla: "متجر سلة",
  zid: "متجر زد",
  shopify: "متجر Shopify",
  instagram: "منشور إنستغرام / تيك توك",
  whatsapp: "كتالوج واتساب للأعمال",
  marketplace: "نون / أمازون",
};

const DIALECTS = {
  fusha: "عربية فصحى مبسطة",
  khaleeji: "لهجة خليجية بيضاء (سعودية/إماراتية)",
  masri: "لهجة مصرية",
  maghribi: "دارجة مغاربية (مغربية، مع كلمات جزائرية شائعة)",
};

// Dialect style guides with few-shot style hints. Title / SEO fields stay in simple Arabic for search; description + bullets use the dialect.
const DIALECT_GUIDE = {
  fusha: `اكتب بعربية فصحى مبسطة وسليمة، بلا لهجة وبلا تعقيد.`,
  khaleeji: `اكتب الوصف والنقاط بلهجة خليجية واضحة ومحببة (سعودية/إماراتية)، لا بالفصحى.
استخدم مفردات مثل: وايد، حيل، مرّة، يجنن، تحفة، ما يتعوّض، الحين، شوف، يوصلك لين باب بيتك، لا يفوتك، سوّ لنفسك.
مثال على الأسلوب المطلوب (للإلهام فقط، لا تنسخه):
«ريحته تجنن وثباته حيل طويل! أول ما ترشّه بتحس إنك مختلف. اطلبه الحين ويوصلك لين باب بيتك، ولا تفوّت العرض.»
«مرّة عملي ويدوم وايد، وسعره يستاهل. هدية تفرّح اللي تحبهم.»`,
  masri: `اكتب الوصف والنقاط بلهجة مصرية دارجة واضحة، لا بالفصحى.
استخدم مفردات مثل: أوي، خالص، دلوقتي، عشان، إزاي، ده/دي، هتحس، مش هتلاقي زيه، حاجة تحفة، يجنن، الشحن لحد باب بيتك.
مثال على الأسلوب المطلوب (للإلهام فقط، لا تنسخه):
«ريحته تجنن وبتفضل معاك طول اليوم! أول ما تحطه هتحس بالفرق. اطلبه دلوقتي والشحن لحد باب بيتك.»
«عملي أوي ومش هتلاقي زيه بالسعر ده. هدية تحفة لأي حد بتحبه.»`,
  maghribi: `اكتب الوصف والنقاط بالدارجة المغاربية (المغربية أساساً، ويجوز كلمات جزائرية شائعة)، لا بالفصحى.
استخدم مفردات مثل: بزاف، واعر، مزيان، بغيتي، ديالك، كيعطيك، غادي، دابا، فاش، ماشي غير، واجد، التوصيل لباب الدار، الدفع عند الاستلام.
مثال على الأسلوب المطلوب (للإلهام فقط، لا تنسخه):
«الريحة ديالو واعرة بزاف وكتبقى معاك النهار كامل! بغيتي تبهر الناس؟ طلبو دابا والتوصيل لباب الدار.»
«عملي بزاف وثمنو مزيان. هدية زوينة لكل واحد كتحب.»`,
};

const TONES = {
  luxury: "فاخر وراقٍ",
  friendly: "ودود وقريب",
  persuasive: "إقناعي يركّز على البيع",
  pro: "احترافي ومعلوماتي",
};

function buildPrompt(input) {
  const platform = PLATFORMS[input.platform] || PLATFORMS.salla;
  const dialect = DIALECTS[input.dialect] || DIALECTS.fusha;
  const tone = TONES[input.tone] || TONES.persuasive;
  const guide = DIALECT_GUIDE[input.dialect] || DIALECT_GUIDE.fusha;
  return `أنت كاتب محتوى تجارة إلكترونية عربي محترف وخبير SEO.
اكتب محتوى منتج جاهزاً للنسخ واللصق.

المنتج: ${input.name}
التصنيف: ${input.category || "غير محدد"}
المواصفات والمميزات: ${input.features || "غير محددة"}
الجمهور المستهدف: ${input.audience || "عام"}
السعر (اختياري): ${input.price || "غير محدد"}
المنصة: ${platform}
اللغة/اللهجة: ${dialect}
النبرة: ${tone}

تعليمات اللهجة (مهمة جداً — التزم بها بوضوح في "description" و"bullets"):
${guide}
عنوان المنتج وعنوان SEO ووصف الميتا والكلمات المفتاحية تُكتب بعربية مبسطة مفهومة لأنها لمحركات البحث، ويجوز أن تضيف في "keywords" كلمتين أو ثلاثاً بالطريقة التي يبحث بها أهل اللهجة.

أعد JSON فقط بدون أي نص آخر وبدون علامات markdown، بهذا الشكل:
{
 "title": "عنوان منتج جذاب لا يتجاوز 70 حرفاً",
 "description": "وصف من 2 إلى 3 فقرات قصيرة يركز على الفوائد لا المواصفات فقط، مناسب للمنصة",
 "bullets": ["5 نقاط مميزات قصيرة تبدأ كل منها بفائدة"],
 "seo_title": "عنوان SEO أقل من 60 حرفاً",
 "meta_description": "وصف ميتا أقل من 155 حرفاً",
 "keywords": ["6 كلمات مفتاحية عربية يبحث بها المشترون"],
 "hashtags": ["6 هاشتاقات عربية مناسبة"],
 "english": "ترجمة إنجليزية تسويقية قصيرة للعنوان والوصف"
}
اكتب بالحروف العربية فقط (ويُسمح بالأرقام وأسماء العلامات بالإنجليزية) ولا تستخدم أي لغة أخرى داخل النص العربي. لا تخترع مواصفات تقنية غير مذكورة. لا تذكر أسعاراً غير مذكورة.`;
}

// ---- demo fallback ----
// Offline template generator used when the AI backend is unavailable (demo mode).
function demoGenerate(input) {
  const name = (input.name || "المنتج").trim();
  const cat = (input.category || "").trim();
  const feats = (input.features || "")
    .split(/[\n،,.-]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);
  const audience = (input.audience || "كل من يبحث عن الجودة").trim();
  const bullets = (feats.length ? feats : ["جودة عالية", "تصميم عملي", "سهل الاستخدام", "قيمة ممتازة مقابل السعر", "مناسب كهدية"]).map(
    (f) => `✔ ${f} — لتجربة أفضل كل يوم`
  );
  return {
    title: `${name}${cat ? " | " + cat : ""} — جودة تستحقها`,
    description: `اكتشف ${name}، الخيار المثالي لـ${audience}. صُمم ليمنحك تجربة مريحة وعملية تدوم طويلاً${feats.length ? "، ويتميز بـ" + feats.slice(0, 3).join(" و") : ""}.\n\nسواء كنت تشتريه لنفسك أو كهدية لمن تحب، ستلاحظ الفرق من أول استخدام. اطلبه الآن واستمتع بتوصيل سريع وخدمة عملاء موثوقة.`,
    bullets,
    seo_title: `${name} ${cat} | اشترِ أونلاين`.slice(0, 60),
    meta_description: `تسوق ${name} بأفضل جودة${cat ? " ضمن " + cat : ""}. ${feats.slice(0, 2).join("، ")}. اطلب الآن مع توصيل سريع.`.slice(0, 155),
    keywords: [name, cat, `شراء ${name}`, `${name} اونلاين`, `افضل ${cat || name}`, `سعر ${name}`].filter(Boolean),
    hashtags: [`#${name.replace(/\s+/g, "_")}`, cat ? `#${cat.replace(/\s+/g, "_")}` : "#تسوق_اونلاين", "#متجر_الكتروني", "#عروض", "#تسوق", "#السعودية"],
    english: `${name} — quality you deserve. Designed for ${audience}, practical and long-lasting. Order now.`,
    demo: true,
  };
}
