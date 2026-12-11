import { NextResponse } from "next/server";
import { writeClient } from "@/sanity/lib/client";
import { findCustomerByEmail, newResetToken, rateLimit } from "@/lib/auth";
import { canEmailCustomers, escapeHtml, sendEmail } from "@/lib/email";
import { emailLayout } from "@/lib/orders";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://tanama.gr";

// «Ξεχάσατε τον κωδικό;». Απαντά πάντα το ίδιο, ώστε να μη φαίνεται ποια email έχουν λογαριασμό.
export async function POST(req: Request) {
  if (!rateLimit(req, "forgot", 5, 15 * 60_000)) return NextResponse.json({ error: "tooMany" }, { status: 429 });
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase().slice(0, 120) : "";
  const en = body?.locale === "en";
  if (!email) return NextResponse.json({ error: "missingFields" }, { status: 400 });

  const customer = await findCustomerByEmail(email);
  if (customer && !customer.disabled && !canEmailCustomers()) {
    console.error("Επαναφορά κωδικού: δεν στάλθηκε email γιατί λείπει το RESEND_FROM (επιβεβαιωμένο domain στο Resend)");
  }
  if (customer && !customer.disabled && canEmailCustomers()) {
    const { token, hash, expires } = newResetToken();
    await writeClient().patch(customer._id).set({ resetTokenHash: hash, resetTokenExpires: expires }).commit();
    const link = `${SITE_URL}${en ? "/en" : ""}/reset-password?token=${token}`;
    const name = escapeHtml(customer.firstName || "");
    await sendEmail({
      to: customer.email,
      subject: en ? "Reset your password | T'ÁNAMA" : "Επαναφορά κωδικού | T'ÁNAMA",
      html: emailLayout(
        en ? "Reset your password" : "Επαναφορά κωδικού",
        `<p>${en ? "Hello" : "Γεια σας"} ${name},</p>
         <p>${en ? "We received a request to reset your password. The link is valid for 1 hour." : "Λάβαμε αίτημα επαναφοράς του κωδικού σας. Το link ισχύει για 1 ώρα."}</p>
         <p style="text-align:center;margin:28px 0"><a href="${link}" style="background:#294038;color:#fff;padding:12px 26px;border-radius:8px;text-decoration:none;font-weight:bold">${en ? "SET A NEW PASSWORD" : "ΟΡΙΣΜΟΣ ΝΕΟΥ ΚΩΔΙΚΟΥ"}</a></p>
         <p style="color:#888;font-size:13px">${en ? "If you did not request this, you can ignore this email; your password will not change." : "Αν δεν το ζητήσατε εσείς, αγνοήστε αυτό το email· ο κωδικός σας δεν αλλάζει."}</p>`,
      ),
    });
  }
  return NextResponse.json({ ok: true });
}
