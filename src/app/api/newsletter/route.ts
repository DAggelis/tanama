import { NextResponse } from "next/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Εγγραφή στο newsletter (Brevo). Προαιρετικά BREVO_LIST_ID για συγκεκριμένη λίστα.
export async function POST(request: Request) {
  try {
    const { email } = await request.json().catch(() => ({}));
    const clean = typeof email === "string" ? email.trim().toLowerCase().slice(0, 120) : "";
    if (!EMAIL_RE.test(clean)) {
      return NextResponse.json({ error: "Το email δεν είναι έγκυρο" }, { status: 400 });
    }
    if (!process.env.BREVO_API_KEY) {
      console.error("Newsletter: BREVO_API_KEY λείπει");
      return NextResponse.json({ error: "Κάτι πήγε στραβά" }, { status: 500 });
    }
    const listId = Number(process.env.BREVO_LIST_ID);
    const base = process.env.BREVO_BASE_URL || "https://api.brevo.com";
    const response = await fetch(`${base}/v3/contacts`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": process.env.BREVO_API_KEY,
      },
      body: JSON.stringify({ email: clean, updateEnabled: true, ...(listId ? { listIds: [listId] } : {}) }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("Brevo Error Detail:", errorData);
      return NextResponse.json({ error: "Η εγγραφή δεν ολοκληρώθηκε" }, { status: 502 });
    }
    return NextResponse.json({ message: "Επιτυχής εγγραφή!" });
  } catch (error) {
    console.error("Newsletter API Error:", error);
    return NextResponse.json({ error: "Κάτι πήγε στραβά" }, { status: 500 });
  }
}
