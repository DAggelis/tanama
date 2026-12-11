import { NextResponse } from "next/server";
import { writeClient } from "@/sanity/lib/client";
import { MIN_PASSWORD, getCurrentCustomer, hashPassword, rateLimit, setSessionCookie, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  if (!rateLimit(req, "password", 10, 15 * 60_000)) return NextResponse.json({ error: "tooMany" }, { status: 429 });
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => null);
  const current = typeof b?.current === "string" ? b.current : "";
  const next = typeof b?.next === "string" ? b.next : "";
  if (next.length < MIN_PASSWORD || next.length > 200) return NextResponse.json({ error: "passwordShort" }, { status: 400 });
  if (!(await verifyPassword(current, customer.passwordHash))) return NextResponse.json({ error: "wrongPassword" }, { status: 400 });

  // Νέα έκδοση session: οι άλλες συσκευές αποσυνδέονται, αυτή μένει συνδεδεμένη
  const version = (customer.sessionVersion || 0) + 1;
  await writeClient().patch(customer._id).set({ passwordHash: await hashPassword(next), sessionVersion: version }).commit();
  await setSessionCookie(customer._id, version);
  return NextResponse.json({ ok: true });
}
