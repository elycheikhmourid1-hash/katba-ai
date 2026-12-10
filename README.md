# كَتبة (Katba) — Arabic AI product-description writer

A product of **AICore Digital LLC** (aicoredigital.com).

Paste a product name + features → get an Arabic title, description, feature bullets, SEO title, meta description, keywords, hashtags and a short English version, tuned for Salla, Zid, Shopify, Instagram/TikTok, WhatsApp Catalog, Noon/Amazon, in Fusha / Khaleeji / Masri / Maghribi.

## Stack
- Next.js (App Router) on Vercel (Hobby)
- AI via Vercel AI Gateway (`ai` SDK, model `openai/gpt-4o-mini` by default). On Vercel, auth is automatic via OIDC; locally set `AI_GATEWAY_API_KEY`.
- If AI is unavailable the tool falls back to an offline **demo mode** template.
- Freemium: `FREE_USES` (default 3) per visitor, tracked by a signed cookie + localStorage + per-IP throttle. Then an "Upgrade" wall linking to `PAYMENT_URL`.

## Env vars
See `.env.example`: `PAYMENT_URL`, `FREE_USES`, `AI_MODEL`, `USAGE_SECRET`.

## Dev
```
npm install && npm run dev
```
