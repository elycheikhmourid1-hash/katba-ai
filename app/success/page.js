"use client";
import { useEffect, useState } from "react";

const CONTACT = "elycheikh@aicoredigital.com";

export default function Success() {
  const [st, setSt] = useState({ phase: "loading" });

  useEffect(() => {
    const sid = new URLSearchParams(window.location.search).get("session_id");
    if (!sid) { setSt({ phase: "none" }); return; }
    fetch("/api/activate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session_id: sid }) })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setSt({ phase: "ok", d });
        else if (d.manual) setSt({ phase: "manual", sid });
        else setSt({ phase: "fail" });
      })
      .catch(() => setSt({ phase: "manual", sid }));
  }, []);

  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "64px 20px", textAlign: "center" }}>
      <div style={{ fontSize: 56 }}>🎉</div>
      <h1 style={{ margin: "12px 0" }}>شكراً لك! تمّ استلام دفعتك</h1>
      {st.phase === "loading" && <p>جارٍ تفعيل حسابك…</p>}
      {st.phase === "ok" && (
        <>
          <p>تم تفعيل <b>{st.d.planName}</b> على هذا المتصفح. رصيدك: <b>{st.d.limit - st.d.used}</b> من {st.d.limit} وصف{st.d.period === "month" ? " هذا الشهر" : ""}.</p>
          <a className="btn primary big" href="/#tool">ابدأ الكتابة الآن ←</a>
        </>
      )}
      {st.phase === "manual" && (
        <>
          <p>سنفعّل رصيدك يدوياً خلال ساعات قليلة. أرسل لنا رقم العملية التالي على البريد وسنرد عليك فوراً:</p>
          <p dir="ltr" style={{ background: "#fff", border: "1px solid #e6e1d6", borderRadius: 12, padding: 12, wordBreak: "break-all" }}>{st.sid}</p>
          <p><a href={`mailto:${CONTACT}?subject=${encodeURIComponent("تفعيل كَتبة")}&body=${encodeURIComponent(st.sid)}`}>{CONTACT}</a></p>
          <a className="btn ghost" href="/">العودة للرئيسية</a>
        </>
      )}
      {st.phase === "fail" && (
        <>
          <p>لم نتمكن من التحقق من الدفعة. إن كنت قد دفعت فعلاً راسلنا على <a href={`mailto:${CONTACT}`}>{CONTACT}</a> وسنساعدك.</p>
          <a className="btn ghost" href="/">العودة للرئيسية</a>
        </>
      )}
      {st.phase === "none" && (
        <>
          <p>لا توجد عملية دفع مرتبطة بهذه الصفحة.</p>
          <a className="btn ghost" href="/">العودة للرئيسية</a>
        </>
      )}
      <p className="muted" style={{ marginTop: 32 }}>كَتبة — منتج من AICore Digital LLC</p>
    </main>
  );
}
