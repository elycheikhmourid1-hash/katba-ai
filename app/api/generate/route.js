import { generateText } from "ai";
import { cookies } from "next/headers";
import crypto from "node:crypto";
import { buildPrompt } from "@/lib/prompt";
import { demoGenerate } from "@/lib/demo";

export const runtime = "nodejs";
export const maxDuration = 30;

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
  if (used >= FREE_USES) {
    return Response.json({ error: "limit", paymentUrl, used, free: FREE_USES }, { status: 402 });
  }
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  if (!ipAllowed(ip)) {
    return Response.json({ error: "limit", paymentUrl, used: FREE_USES, free: FREE_USES }, { status: 402 });
  }

  let result;
  let mode = "ai";
  try {
    const { text } = await generateText({
      model: process.env.AI_MODEL || "openai/gpt-4o-mini",
      prompt: buildPrompt(input),
      maxOutputTokens: 1400,
      temperature: 0.8,
    });
    result = parseJson(text);
  } catch (e) {
    console.error("AI generation failed, falling back to demo:", e?.message);
    result = demoGenerate(input);
    mode = "demo";
  }

  const next = used + 1;
  jar.set(COOKIE, `${next}.${sign(next)}`, {
    httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  return Response.json({ result, mode, used: next, free: FREE_USES, paymentUrl });
}
