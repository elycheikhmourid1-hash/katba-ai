import crypto from "node:crypto";

// Plans are identified by metadata set on the Stripe Payment Links (metadata.app = "katba", metadata.plan = ...)
export const PLANS = {
  pack100: { limit: 100, period: "once", name: "باقة 100 وصف" },
  pro600: { limit: 600, period: "month", name: "كَتبة Pro" },
};

export const COOKIE_PRO = "katba_pro";
const SECRET = () => process.env.USAGE_SECRET || "katba-dev-secret";
const KEY = () => process.env.STRIPE_SECRET_KEY || "";

export const stripeEnabled = () => KEY().length > 10;
export const validSessionId = (s) => typeof s === "string" && /^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(s);

export function signSid(sid) {
  const h = crypto.createHmac("sha256", SECRET()).update("pro:" + sid).digest("hex").slice(0, 24);
  return `${sid}.${h}`;
}
export function readSid(raw) {
  if (!raw) return null;
  const i = raw.lastIndexOf(".");
  if (i < 0) return null;
  const sid = raw.slice(0, i);
  const h = raw.slice(i + 1);
  if (!validSessionId(sid)) return null;
  const want = signSid(sid).split(".").pop();
  try {
    return crypto.timingSafeEqual(Buffer.from(h), Buffer.from(want)) ? sid : null;
  } catch { return null; }
}

async function stripe(path, form) {
  const resp = await fetch((process.env.STRIPE_API_BASE || "https://api.stripe.com/v1") + path, {
    method: form ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${KEY()}`,
      ...(form ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: form ? new URLSearchParams(form).toString() : undefined,
    cache: "no-store",
  });
  if (resp.status === 404) return null;
  if (!resp.ok) throw new Error(`stripe ${resp.status}`);
  return resp.json();
}

async function customerForSession(sid, s) {
  const q = encodeURIComponent(`metadata['katba_session']:'${sid}'`);
  const found = await stripe(`/customers/search?query=${q}&limit=1`);
  if (found?.data?.length) return found.data[0];
  const email = s.customer_details?.email || "";
  const form = { "metadata[katba_session]": sid, "metadata[app]": "katba", description: "Katba buyer" };
  if (email) form.email = email;
  return stripe("/customers", form);
}

const monthKey = () => new Date().toISOString().slice(0, 7); // YYYY-MM (UTC)

// Verifies a Checkout Session server-side and returns the buyer's entitlement + usage (usage lives in Stripe customer metadata).
export async function getEntitlement(sid) {
  if (!stripeEnabled() || !validSessionId(sid)) return null;
  const s = await stripe(`/checkout/sessions/${sid}?expand[]=subscription&expand[]=customer`);
  if (!s || s.status !== "complete" || s.metadata?.app !== "katba") return null;
  const plan = PLANS[s.metadata?.plan];
  if (!plan) return null;
  let paid = false;
  if (s.mode === "payment") paid = s.payment_status === "paid";
  else if (s.mode === "subscription") paid = ["active", "trialing"].includes(s.subscription?.status);
  if (!paid) return null;
  let customer = s.customer;
  // One-time Payment Links only create a Customer when "create customer" is enabled. If the session has none,
  // find (or create once) a Customer tagged with this session id, so usage can be tracked there.
  if (!customer && s.mode === "payment") customer = await customerForSession(sid, s);
  const customerId = typeof customer === "string" ? customer : customer?.id;
  if (!customerId) return null;
  if (typeof customer === "string") customer = await stripe(`/customers/${customer}`);
  const periodKey = plan.period === "month" ? monthKey() : "once";
  const used = parseInt(customer?.metadata?.[`katba_used_${periodKey}`] || "0", 10) || 0;
  return { plan: s.metadata.plan, planName: plan.name, limit: plan.limit, used, customerId, periodKey, period: plan.period };
}

export async function addUse(ent) {
  await stripe(`/customers/${ent.customerId}`, { [`metadata[katba_used_${ent.periodKey}]`]: String(ent.used + 1) });
}

export const summary = (e) => ({ plan: e.plan, planName: e.planName, limit: e.limit, used: e.used, period: e.period });
