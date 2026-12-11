import "server-only";

// Email συναλλαγών μέσω Resend (το Brevo μένει μόνο για το newsletter).
//
// - RESEND_API_KEY: το κλειδί από resend.com → API Keys
// - RESEND_FROM: π.χ. "T'ÁNAMA <orders@tanama.gr>". Χρειάζεται επιβεβαιωμένο domain στο Resend.
//   Χωρίς αυτό, το Resend στέλνει μόνο στο email του δικού σου λογαριασμού (από onboarding@resend.dev),
//   άρα φτάνουν μόνο οι ειδοποιήσεις προς εσένα και όχι τα email προς τους πελάτες.

export const canEmailCustomers = () => !!process.env.RESEND_FROM && !!process.env.RESEND_API_KEY;

export async function sendEmail(opts: { to: string; subject: string; html: string; replyTo?: string }): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("RESEND_API_KEY λείπει: το email δεν στάλθηκε:", opts.subject);
    return false;
  }
  const from = process.env.RESEND_FROM || "T'ÁNAMA <onboarding@resend.dev>";
  const base = process.env.RESEND_BASE_URL || "https://api.resend.com";
  try {
    const res = await fetch(`${base}/emails`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [opts.to],
        subject: opts.subject,
        html: opts.html,
        ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
      }),
    });
    if (!res.ok) {
      console.error("Resend email error:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("Resend email error:", err);
    return false;
  }
}

export function escapeHtml(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
