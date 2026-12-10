# كَتبة (Katba) — Arabic AI product-description writer

A product of **AICore Digital LLC** (aicoredigital.com).

Paste a product name + features → get an Arabic title, description, feature bullets, SEO title, meta description, keywords, hashtags and a short English version, tuned for Salla, Zid, Shopify, Instagram/TikTok, WhatsApp Catalog, Noon/Amazon, in Fusha / Khaleeji / Masri / Maghribi.

## Stack
- Next.js (App Router) on Vercel (Hobby)
- AI via Google Gemini API free tier (`GEMINI_API_KEY`, default models `gemini-3.5-flash-lite` then `gemini-3.1-flash-lite`).
- If the key is missing or the Gemini call fails, the tool falls back to an offline **demo mode** template.
- Freemium: `FREE_USES` (default 3) per visitor, tracked by a signed cookie + localStorage + per-IP throttle. Then an "Upgrade" wall linking to `PAYMENT_URL`.

## Env vars
See `.env.example`: `GEMINI_API_KEY`, `GEMINI_MODEL`, `PAYMENT_URL`, `FREE_USES`, `USAGE_SECRET`.

## Dev
```
npm install && npm run dev
```
