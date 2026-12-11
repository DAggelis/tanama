import "server-only";
import { createHash, createHmac, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { cookies } from "next/headers";
import { writeClient } from "@/sanity/lib/client";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_COOKIE = "tn_session";
const SESSION_DAYS = 30;
export const MIN_PASSWORD = 8;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Τα έγγραφα πελατών έχουν id "customers.xxx": η τελεία τα κάνει ιδιωτικά στο Sanity
// (δεν διαβάζονται χωρίς token, ακόμη κι αν το dataset είναι δημόσιο).
export const newCustomerId = () => `customers.${randomUUID()}`;

export interface Customer {
  _id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  address?: { street?: string; city?: string; zipCode?: string; countryCode?: string };
  locale?: string;
  disabled?: boolean;
  passwordHash?: string;
  sessionVersion?: number;
  resetTokenHash?: string;
  resetTokenExpires?: string;
}

// ---------------- Κωδικοί ----------------

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored?: string): Promise<boolean> {
  const [algo, saltHex, hashHex] = (stored || "").split("$");
  if (algo !== "scrypt" || !saltHex || !hashHex) {
    // Ίδιος χρόνος απάντησης κι όταν ο λογαριασμός δεν υπάρχει
    await scrypt(password, Buffer.alloc(16), 64);
    return false;
  }
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// ---------------- Session cookie ----------------

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 16) return s;
  // Εφεδρικό: παράγεται από το token του Sanity, ώστε το site να δουλεύει και χωρίς AUTH_SECRET
  const token = process.env.SANITY_API_WRITE_TOKEN;
  if (!token) throw new Error("Missing environment variable: AUTH_SECRET");
  return createHash("sha256").update(`tanama-session|${token}`).digest("hex");
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

function encodeSession(customerId: string, version: number): string {
  const payload = Buffer.from(JSON.stringify({ c: customerId, v: version, e: Date.now() + SESSION_DAYS * 86400_000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decodeSession(value: string | undefined): { c: string; v: number } | null {
  if (!value) return null;
  const [payload, sig] = value.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof data.c !== "string" || typeof data.v !== "number" || Date.now() > data.e) return null;
    return { c: data.c, v: data.v };
  } catch {
    return null;
  }
}

export async function setSessionCookie(customerId: string, version: number) {
  (await cookies()).set(SESSION_COOKIE, encodeSession(customerId, version), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

// Ο συνδεδεμένος πελάτης, ή null. Ελέγχει κάθε φορά στο Sanity ότι ο λογαριασμός
// υπάρχει, δεν είναι απενεργοποιημένος και ότι ο κωδικός δεν έχει αλλάξει από τότε.
export async function getCurrentCustomer(): Promise<Customer | null> {
  const session = decodeSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session || !session.c.startsWith("customers.")) return null;
  let customer: Customer | null = null;
  try {
    customer = await writeClient().getDocument<Customer>(session.c) ?? null;
  } catch (err) {
    console.error("getCurrentCustomer:", err);
    return null;
  }
  if (!customer || customer.disabled || (customer.sessionVersion || 0) !== session.v) return null;
  return customer;
}

export async function findCustomerByEmail(email: string): Promise<Customer | null> {
  return writeClient().fetch<Customer | null>(`*[_type == "customer" && email == $email][0]`, { email: email.toLowerCase() });
}

// Τα δημόσια στοιχεία του πελάτη (χωρίς hashes)
export function publicCustomer(c: Customer) {
  return {
    email: c.email,
    firstName: c.firstName || "",
    lastName: c.lastName || "",
    phone: c.phone || "",
    address: {
      street: c.address?.street || "",
      city: c.address?.city || "",
      zipCode: c.address?.zipCode || "",
      countryCode: c.address?.countryCode || "",
    },
  };
}
export type PublicCustomer = ReturnType<typeof publicCustomer>;

// ---------------- Επαναφορά κωδικού ----------------

export function newResetToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token), expires: new Date(Date.now() + 3600_000).toISOString() };
}

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// ---------------- Όριο προσπαθειών ----------------

const buckets = new Map<string, number[]>();

// Απλό όριο ανά IP (ανά instance του server): π.χ. 10 συνδέσεις / 15 λεπτά
export function rateLimit(req: Request, key: string, max: number, windowMs: number): boolean {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  const id = `${key}:${ip}`;
  const now = Date.now();
  const hits = (buckets.get(id) || []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    buckets.set(id, hits);
    return false;
  }
  hits.push(now);
  buckets.set(id, hits);
  if (buckets.size > 5000) buckets.clear();
  return true;
}
