import { NextResponse } from "next/server";
import { getCurrentCustomer, publicCustomer } from "@/lib/auth";

// Στοιχεία του συνδεδεμένου πελάτη (για συμπλήρωση του ταμείου)
export async function GET() {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ customer: null }, { headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ customer: publicCustomer(customer) }, { headers: { "Cache-Control": "no-store" } });
}
