import { NextResponse } from "next/server";
import { buildQuote, sanitizeLines } from "@/lib/quote";

// Τιμές, μεταφορικά και σύνολο για το ταμείο, υπολογισμένα στον server
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const lines = sanitizeLines(body?.items);
    const country = typeof body?.country === "string" ? body.country.toUpperCase().slice(0, 2) : "GR";
    const quote = await buildQuote(lines, country, body?.locale === "en" ? "en" : "el");
    return NextResponse.json(quote);
  } catch (err) {
    console.error("quote error:", err);
    return NextResponse.json({ error: "quoteFailed" }, { status: 500 });
  }
}
