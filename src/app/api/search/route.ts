import { NextResponse } from "next/server";
import { searchProducts } from "@/lib/data";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const limit = Number(searchParams.get("limit")) || 5;
  try {
    const products = await searchProducts(q, limit, searchParams.get("lang") === "en" ? "en" : "el");
    return NextResponse.json(products, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (err) {
    console.error("search error:", err);
    return NextResponse.json([], { status: 500 });
  }
}
