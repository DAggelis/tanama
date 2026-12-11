import { NextResponse } from "next/server";
import { findCustomerByEmail, rateLimit, setSessionCookie, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  if (!rateLimit(req, "login", 10, 15 * 60_000)) return NextResponse.json({ error: "tooMany" }, { status: 429 });
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase().slice(0, 120) : "";
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  if (!email || !password) return NextResponse.json({ error: "missingFields" }, { status: 400 });

  const customer = await findCustomerByEmail(email);
  const valid = await verifyPassword(password, customer?.passwordHash);
  if (!customer || !valid || customer.disabled) return NextResponse.json({ error: "invalidCredentials" }, { status: 401 });

  await setSessionCookie(customer._id, customer.sessionVersion || 0);
  return NextResponse.json({ ok: true });
}
