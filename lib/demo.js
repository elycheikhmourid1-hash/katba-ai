// Offline template generator used when the AI backend is unavailable (demo mode).
export function demoGenerate(input) {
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
