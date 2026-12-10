import Tool from "../components/Tool";

export const dynamic = "force-dynamic";

const features = [
  ["⚡", "10 ثوانٍ بدل ساعة", "اكتب اسم المنتج وبعض المواصفات، واحصل على محتوى كامل جاهز للنسخ."],
  ["🛍️", "لكل المنصات", "سلة، زد، Shopify، إنستغرام وتيك توك، كتالوج واتساب، نون وأمازون."],
  ["🗣️", "بلهجة عميلك", "فصحى مبسطة، خليجي، مصري، أو مغاربي — بالنبرة التي تناسب علامتك."],
  ["🔎", "SEO جاهز", "عنوان SEO، وصف ميتا، كلمات مفتاحية وهاشتاقات تجلب زيارات مجانية."],
  ["🇬🇧", "نسخة إنجليزية", "ترجمة تسويقية قصيرة لعملائك غير الناطقين بالعربية."],
  ["🔓", "بدون تثبيت أو اشتراك إجباري", "لا تطبيق، لا ربط بالمتجر، لا بطاقة. افتح الصفحة واكتب."],
];

const faqs = [
  ["هل أحتاج إلى حساب؟", "لا. جرّب 3 أوصاف كاملة مجاناً بدون تسجيل أو بطاقة."],
  ["هل يعمل مع متجري على سلة أو زد؟", "نعم، تنسخ المحتوى وتلصقه في صفحة المنتج مباشرة. يعمل أيضاً مع أي منصة أخرى."],
  ["هل المحتوى فريد؟", "نعم، كل وصف يُكتب من جديد حسب منتجك ونبرتك، وليس قالباً منسوخاً."],
  ["كيف أدفع؟", "باقات بسيطة بالدفع مرة واحدة أو شهرياً، بالبطاقة البنكية. ألغِ متى شئت."],
];

export default function Home() {
  const paymentUrl = process.env.PAYMENT_URL || "";
  const paymentUrlPro = process.env.PAYMENT_URL_PRO || "";
  const free = parseInt(process.env.FREE_USES || "3", 10);
  return (
    <main>
      <header className="nav">
        <div className="wrap navin">
          <a href="#" className="logo"><span className="mark">ك</span> كَتبة</a>
          <nav>
            <a href="#tool">جرّب الآن</a>
            <a href="#pricing">الأسعار</a>
            <a href="#faq">الأسئلة</a>
          </nav>
        </div>
      </header>

      <section className="hero">
        <div className="wrap">
          <span className="pill">جديد · مدعوم بالذكاء الاصطناعي</span>
          <h1>وصف منتجات عربي <em>يبيع</em>،<br />في 10 ثوانٍ</h1>
          <p className="lead">
            كَتبة تكتب لك العنوان والوصف ونقاط المميزات وSEO والهاشتاقات لمتجرك على سلة وزد وShopify
            وإنستغرام وواتساب — بلهجة عميلك ونبرة علامتك.
          </p>
          <div className="cta-row">
            <a href="#tool" className="btn primary">اكتب أول وصف مجاناً ←</a>
            <span className="muted">{free} أوصاف مجانية · بدون تسجيل · بدون بطاقة</span>
          </div>
        </div>
      </section>

      <section id="tool" className="wrap">
        <Tool paymentUrl={paymentUrl} paymentUrlPro={paymentUrlPro} free={free} />
      </section>

      <section className="wrap features">
        <h2>لماذا كَتبة؟</h2>
        <div className="grid">
          {features.map(([i, t, d]) => (
            <div className="card" key={t}><div className="ic">{i}</div><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
      </section>

      <section id="pricing" className="wrap pricing">
        <h2>أسعار بسيطة — ادفع فقط عندما يعجبك</h2>
        <div className="grid3">
          <div className="plan">
            <h3>مجاني</h3>
            <div className="price">$0</div>
            <ul><li>{free} أوصاف كاملة</li><li>كل المنصات واللهجات</li><li>بدون تسجيل</li></ul>
            <a href="#tool" className="btn ghost">ابدأ الآن</a>
          </div>
          <div className="plan hot">
            <span className="tag">الأكثر طلباً</span>
            <h3>باقة 100 وصف</h3>
            <div className="price">$4.99 <small>مرة واحدة</small></div>
            <ul><li>100 وصف كامل مع SEO</li><li>لا اشتراك ولا تجديد تلقائي</li><li>الرصيد لا ينتهي</li></ul>
            <a href={paymentUrl || "#upgrade-soon"} className="btn primary" target={paymentUrl ? "_blank" : undefined} rel="noopener">اشترِ الباقة</a>
          </div>
          <div className="plan">
            <h3>احترافي</h3>
            <div className="price">$9.99 <small>/ شهرياً</small></div>
            <ul><li>حتى 600 وصف شهرياً</li><li>أولوية في السرعة</li><li>مثالي للمتاجر الكبيرة والوكالات</li></ul>
            <a href={paymentUrlPro || "#upgrade-soon"} className="btn ghost" target={paymentUrlPro ? "_blank" : undefined} rel="noopener">اشترك</a>
          </div>
        </div>
        <p id="upgrade-soon" className="muted center">{paymentUrl && paymentUrlPro ? "" : "الدفع الإلكتروني يُفعَّل قريباً جداً."}</p>
      </section>

      <section id="faq" className="wrap faq">
        <h2>أسئلة شائعة</h2>
        {faqs.map(([q, a]) => (
          <details key={q}><summary>{q}</summary><p>{a}</p></details>
        ))}
      </section>

      <footer className="foot">
        <div className="wrap">
          <p>كَتبة منتج من <a href="https://aicoredigital.com" target="_blank" rel="noopener">AICore Digital LLC</a> — فرجينيا، الولايات المتحدة.</p>
          <p className="muted">© {new Date().getFullYear()} AICore Digital. جميع الحقوق محفوظة.</p>
        </div>
      </footer>
    </main>
  );
}
