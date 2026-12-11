import { NextResponse } from "next/server";
import { writeClient } from "@/sanity/lib/client";
import { getCurrentCustomer } from "@/lib/auth";
import { countriesList } from "@/utils/countries";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => null);
  if (!b) return NextResponse.json({ error: "invalidRequest" }, { status: 400 });

  const firstName = str(b.firstName, 80);
  const lastName = str(b.lastName, 80);
  if (!firstName || !lastName) return NextResponse.json({ error: "missingFields" }, { status: 400 });
  const countryCode = str(b.countryCode, 2).toUpperCase();

  await writeClient()
    .patch(customer._id)
    .set({
      firstName,
      lastName,
      phone: str(b.phone, 40),
      address: {
        street: str(b.street, 200),
        city: str(b.city, 80),
        zipCode: str(b.zipCode, 20),
        countryCode: countriesList.some((c) => c.code === countryCode) ? countryCode : "",
      },
      ...(b.locale === "en" || b.locale === "el" ? { locale: b.locale } : {}),
    })
    .commit();
  return NextResponse.json({ ok: true });
}
