import { cookies } from "next/headers";
import { COOKIE_PRO, stripeEnabled, validSessionId, signSid, readSid, getEntitlement, summary } from "../../../lib/stripe";

export const runtime = "nodejs";

export async function GET() {
  const jar = await cookies();
  const sid = readSid(jar.get(COOKIE_PRO)?.value);
  if (!sid || !stripeEnabled()) return Response.json({ active: false });
  try {
    const ent = await getEntitlement(sid);
    return Response.json(ent ? { active: true, ...summary(ent) } : { active: false });
  } catch {
    return Response.json({ active: false });
  }
}

export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch {}
  const sid = body?.session_id;
  if (!validSessionId(sid)) return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  // Without a Stripe secret key we cannot verify the payment automatically -> manual activation message.
  if (!stripeEnabled()) return Response.json({ ok: false, manual: true });
  try {
    const ent = await getEntitlement(sid);
    if (!ent) return Response.json({ ok: false, error: "not_paid" }, { status: 404 });
    const jar = await cookies();
    jar.set(COOKIE_PRO, signSid(sid), { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 * 60 * 24 * 400 });
    return Response.json({ ok: true, ...summary(ent) });
  } catch {
    return Response.json({ ok: false, manual: true });
  }
}
