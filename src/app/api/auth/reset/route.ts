import { NextResponse } from "next/server";
import { writeClient } from "@/sanity/lib/client";
import { MIN_PASSWORD, hashPassword, hashToken, rateLimit, setSessionCookie, type Customer } from "@/lib/auth";

export async function POST(req: Request) {
  if (!rateLimit(req, "reset", 10, 15 * 60_000)) return NextResponse.json({ error: "tooMany" }, { status: 429 });
  const body = await req.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token.slice(0, 200) : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!token) return NextResponse.json({ error: "invalidLink" }, { status: 400 });
  if (password.length < MIN_PASSWORD || password.length > 200) return NextResponse.json({ error: "passwordShort" }, { status: 400 });

  const client = writeClient();
  const customer = await client.fetch<Customer | null>(`*[_type == "customer" && resetTokenHash == $h][0]`, { h: hashToken(token) });
  if (!customer || customer.disabled || !customer.resetTokenExpires || Date.parse(customer.resetTokenExpires) < Date.now()) {
    return NextResponse.json({ error: "invalidLink" }, { status: 400 });
  }

  // Νέος κωδικός, το link ακυρώνεται και όλες οι παλιές συνδέσεις λήγουν
  const version = (customer.sessionVersion || 0) + 1;
  await client
    .patch(customer._id)
    .ifRevisionId((customer as Customer & { _rev: string })._rev)
    .set({ passwordHash: await hashPassword(password), sessionVersion: version })
    .unset(["resetTokenHash", "resetTokenExpires"])
    .commit();
  await setSessionCookie(customer._id, version);
  return NextResponse.json({ ok: true });
}
