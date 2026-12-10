export const PLATFORMS = {
  salla: "متجر سلة",
  zid: "متجر زد",
  shopify: "متجر Shopify",
  instagram: "منشور إنستغرام / تيك توك",
  whatsapp: "كتالوج واتساب للأعمال",
  marketplace: "نون / أمازون",
};

export const DIALECTS = {
  fusha: "عربية فصحى مبسطة",
  khaleeji: "لهجة خليجية (سعودية) خفيفة",
  masri: "لهجة مصرية خفيفة",
  maghribi: "عربية مبسطة مناسبة للمغرب العربي",
};

export const TONES = {
  luxury: "فاخر وراقٍ",
  friendly: "ودود وقريب",
  persuasive: "إقناعي يركّز على البيع",
  pro: "احترافي ومعلوماتي",
};

export function buildPrompt(input) {
  const platform = PLATFORMS[input.platform] || PLATFORMS.salla;
  const dialect = DIALECTS[input.dialect] || DIALECTS.fusha;
  const tone = TONES[input.tone] || TONES.persuasive;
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
لا تخترع مواصفات تقنية غير مذكورة. لا تذكر أسعاراً غير مذكورة.`;
}
