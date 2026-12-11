import { NextResponse } from "next/server";
import { writeClient } from "@/sanity/lib/client";
import { EMAIL_RE, MIN_PASSWORD, findCustomerByEmail, hashPassword, newCustomerId, rateLimit, setSessionCookie } from "@/lib/auth";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  if (!rateLimit(req, "register", 10, 60 * 60_000)) return NextResponse.json({ error: "tooMany" }, { status: 429 });
  const body = await req.json().catch(() => null);
  const email = str(body?.email, 120).toLowerCase();
  const password = typeof body?.password === "string" ? body.password : "";
  const firstName = str(body?.firstName, 80);
  const lastName = str(body?.lastName, 80);
  const locale = body?.locale === "en" ? "en" : "el";

  if (!email || !password || !firstName || !lastName) return NextResponse.json({ error: "missingFields" }, { status: 400 });
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "invalidEmail" }, { status: 400 });
  if (password.length < MIN_PASSWORD || password.length > 200) return NextResponse.json({ error: "passwordShort" }, { status: 400 });
  if (await findCustomerByEmail(email)) return NextResponse.json({ error: "emailTaken" }, { status: 409 });

  const _id = newCustomerId();
  await writeClient().create({
    _id,
    _type: "customer",
    email,
    firstName,
    lastName,
    locale,
    disabled: false,
    createdAt: new Date().toISOString(),
    passwordHash: await hashPassword(password),
    sessionVersion: 1,
  });
  await setSessionCookie(_id, 1);
  return NextResponse.json({ ok: true });
}
