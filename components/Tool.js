"use client";
import { useEffect, useState } from "react";

const platforms = [["salla", "سلة"], ["zid", "زد"], ["shopify", "Shopify"], ["instagram", "إنستغرام/تيك توك"], ["whatsapp", "واتساب"], ["marketplace", "نون/أمازون"]];
const dialects = [["fusha", "فصحى مبسطة"], ["khaleeji", "خليجي"], ["masri", "مصري"], ["maghribi", "مغاربي (دارجة)"]];
const tones = [["persuasive", "إقناعي"], ["luxury", "فاخر"], ["friendly", "ودود"], ["pro", "احترافي"]];

function Copy({ text }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="copy" onClick={() => { navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1200); }}>
      {ok ? "✓ نُسخ" : "نسخ"}
    </button>
  );
}

function Block({ label, text }) {
  if (!text) return null;
  return (
    <div className="out-block">
      <div className="out-head"><span>{label}</span><Copy text={text} /></div>
      <div className="out-text">{text}</div>
    </div>
  );
}

export default function Tool({ paymentUrl, paymentUrlPro, free }) {
  const [f, setF] = useState({ name: "", category: "", features: "", audience: "", price: "", platform: "salla", dialect: "fusha", tone: "persuasive" });
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState(null);
  const [mode, setMode] = useState("");
  const [err, setErr] = useState("");
  const [used, setUsed] = useState(0);
  const [wall, setWall] = useState(false);
  const [pro, setPro] = useState(null);
  const [quota, setQuota] = useState(false);

  useEffect(() => {
    const u = parseInt(localStorage.getItem("katba_used") || "0", 10);
    setUsed(u);
    fetch("/api/activate").then((r) => r.json()).then((d) => {
      if (d.active) { setPro(d); setWall(false); } else if (u >= free) setWall(true);
    }).catch(() => { if (u >= free) setWall(true); });
  }, [free]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function example() {
    setF({ ...f, name: "عطر عود ملكي 100 مل", category: "عطور", features: "دهن عود كمبودي، ثبات 24 ساعة، زجاجة فاخرة مع علبة هدية، مناسب للرجال والنساء", audience: "محبي العطور الشرقية والهدايا الفاخرة" });
  }

  async function submit(e) {
    e.preventDefault();
    setErr("");
    if (!pro && used >= free) { setWall(true); return; }
    setLoading(true);
    try {
      const r = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      const data = await r.json();
      if (r.status === 402) {
        if (data.error === "quota") { setQuota(true); setPro((p) => (p ? { ...p, used: p.limit } : p)); return; }
        setWall(true); localStorage.setItem("katba_used", String(free)); setUsed(free); return;
      }
      if (!r.ok) { setErr(data.error || "حدث خطأ، حاول مرة أخرى"); return; }
      setRes(data.result); setMode(data.mode);
      if (data.pro) { setPro({ active: true, ...data.pro }); }
      else { setUsed(data.used); localStorage.setItem("katba_used", String(data.used)); }
      setTimeout(() => document.getElementById("out")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch {
      setErr("تعذّر الاتصال، تحقق من الإنترنت وحاول مرة أخرى");
    } finally { setLoading(false); }
  }

  const left = Math.max(0, free - used);
  const proLeft = pro ? Math.max(0, pro.limit - pro.used) : 0;
  const all = res ? [res.title, "", res.description, "", (res.bullets || []).join("\n"), "", "SEO: " + res.seo_title, res.meta_description, "", (res.hashtags || []).join(" ")].join("\n") : "";

  return (
    <div className="tool">
      <div className="tool-head">
        <h2>جرّب كَتبة الآن</h2>
        <span className="counter">{pro ? `${pro.planName}: متبقٍ ${proLeft} من ${pro.limit}${pro.period === "month" ? " هذا الشهر" : ""}` : left > 0 ? `متبقٍ لك ${left} من ${free} مجاناً` : "انتهت المحاولات المجانية"}</span>
      </div>
      <form onSubmit={submit}>
        <div className="row2">
          <label>اسم المنتج *<input value={f.name} onChange={set("name")} placeholder="مثال: عطر عود ملكي 100 مل" required maxLength={200} /></label>
          <label>التصنيف<input value={f.category} onChange={set("category")} placeholder="عطور، ملابس، إلكترونيات…" maxLength={200} /></label>
        </div>
        <label>المواصفات والمميزات<textarea value={f.features} onChange={set("features")} rows={3} placeholder="اكتب أهم المواصفات مفصولة بفواصل: المادة، المقاس، الميزة الأهم…" maxLength={1200} /></label>
        <div className="row2">
          <label>الجمهور المستهدف<input value={f.audience} onChange={set("audience")} placeholder="مثال: الأمهات، الشباب، محبي الرياضة" maxLength={200} /></label>
          <label>السعر (اختياري)<input value={f.price} onChange={set("price")} placeholder="مثال: 149 ر.س" maxLength={200} /></label>
        </div>
        <div className="chips-group"><span>المنصة</span><div className="chips">{platforms.map(([v, l]) => <button type="button" key={v} className={f.platform === v ? "chip on" : "chip"} onClick={() => setF({ ...f, platform: v })}>{l}</button>)}</div></div>
        <div className="row2">
          <div className="chips-group"><span>اللهجة</span><div className="chips">{dialects.map(([v, l]) => <button type="button" key={v} className={f.dialect === v ? "chip on" : "chip"} onClick={() => setF({ ...f, dialect: v })}>{l}</button>)}</div></div>
          <div className="chips-group"><span>النبرة</span><div className="chips">{tones.map(([v, l]) => <button type="button" key={v} className={f.tone === v ? "chip on" : "chip"} onClick={() => setF({ ...f, tone: v })}>{l}</button>)}</div></div>
        </div>
        <div className="actions">
          <button className="btn primary big" disabled={loading}>{loading ? "جارٍ الكتابة…" : "✨ اكتب الوصف"}</button>
          <button type="button" className="link" onClick={example}>جرّب مثالاً جاهزاً</button>
        </div>
        {err && <p className="err">{err}</p>}
      </form>

      {quota && pro && (
        <div className="wall">
          <h3>استهلكت رصيد {pro.planName} 🎯</h3>
          <p>{pro.period === "month" ? "يتجدد رصيدك مع بداية الشهر القادم، أو يمكنك شراء باقة إضافية الآن." : "اشترِ باقة جديدة لمتابعة الكتابة."}</p>
          {paymentUrl ? <a className="btn primary big" href={paymentUrl} target="_blank" rel="noopener">شراء باقة 100 وصف ←</a> : <button className="btn primary big" type="button" disabled>قريباً</button>}
        </div>
      )}
      {wall && !pro && (
        <div className="wall">
          <h3>أعجبك كَتبة؟ 🎉</h3>
          <p>استخدمت أوصافك المجانية. اختر ما يناسبك:</p>
          <div className="wall-btns">
            {paymentUrl ? <a className="btn primary big" href={paymentUrl} target="_blank" rel="noopener">100 وصف بـ $4.99 (مرة واحدة)</a> : <button className="btn primary big" type="button" disabled>الترقية — قريباً</button>}
            {paymentUrlPro && <a className="btn ghost big" href={paymentUrlPro} target="_blank" rel="noopener">Pro: $9.99 / شهر (600 وصف)</a>}
          </div>
        </div>
      )}

      {res && (
        <div id="out" className="out">
          <div className="out-top">
            <h3>المحتوى جاهز ✅</h3>
            <Copy text={all} />
          </div>
          {mode === "demo" && <p className="demo">وضع تجريبي: هذا نموذج مبسّط لأن محرك الذكاء الاصطناعي غير متاح الآن.</p>}
          <Block label="العنوان" text={res.title} />
          <Block label="الوصف" text={res.description} />
          <Block label="نقاط المميزات" text={(res.bullets || []).join("\n")} />
          <Block label="عنوان SEO" text={res.seo_title} />
          <Block label="وصف الميتا" text={res.meta_description} />
          <Block label="كلمات مفتاحية" text={(res.keywords || []).join("، ")} />
          <Block label="هاشتاقات" text={(res.hashtags || []).join(" ")} />
          <div dir="ltr"><Block label="English" text={res.english} /></div>
        </div>
      )}
    </div>
  );
}
