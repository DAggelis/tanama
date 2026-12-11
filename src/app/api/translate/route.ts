import { NextResponse } from "next/server";
import { writeClient } from "@/sanity/lib/client";
import { DeepLError, buildGlossary, translateBlocks, translateTexts } from "@/lib/deepl";
import { translateKnownName } from "@/lib/glossary";
import { rateLimit } from "@/lib/auth";
import { SHOP_SETTINGS_ID } from "@/sanity/schemaTypes/shopSettings";

// Μετάφραση ενός προϊόντος/κατηγορίας από το κουμπί του Studio.
//
// Ασφάλεια: το κουμπί πρώτα γράφει στο πρόχειρο (draft) το πεδίο translateRequestedAt.
// Αυτό μπορεί να το κάνει μόνο κάποιος συνδεδεμένος στο Studio με δικαίωμα επεξεργασίας.
// Εδώ μεταφράζουμε ΜΟΝΟ αν το αίτημα αυτό υπάρχει και είναι πρόσφατο, και μετά το σβήνουμε.
// Έτσι κανείς απ' έξω δεν μπορεί να «ξοδέψει» τους χαρακτήρες του DeepL.

const MAX_AGE_MS = 2 * 60_000;

type Block = { _type: string; _key?: string; children?: { _type: string; text?: string }[] };
type Doc = {
  _id: string;
  _rev: string;
  _type: string;
  translateRequestedAt?: string;
  name?: string;
  nameEn?: string;
  shortDescription?: string;
  shortDescriptionEn?: string;
  longDescription?: Block[];
  longDescriptionEn?: Block[];
  variants?: { _key: string; variantTitle?: string; variantTitleEn?: string }[];
  title?: string;
  titleEn?: string;
};

const empty = (v: unknown) => v == null || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && v.length === 0);

export async function POST(req: Request) {
  if (!rateLimit(req, "translate", 30, 10 * 60_000)) {
    return NextResponse.json({ error: "Πολλά αιτήματα. Δοκιμάστε ξανά σε λίγα λεπτά." }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  const baseId = typeof body?.id === "string" ? body.id.replace(/^drafts\./, "").slice(0, 120) : "";
  if (!baseId) return NextResponse.json({ error: "Λείπει το έγγραφο." }, { status: 400 });

  const client = writeClient();
  const draftId = `drafts.${baseId}`;
  const doc = await client.getDocument<Doc>(draftId);
  const requested = doc?.translateRequestedAt ? Date.parse(doc.translateRequestedAt) : NaN;
  if (!doc || !(Date.now() - requested < MAX_AGE_MS) || !["product", "category"].includes(doc._type)) {
    return NextResponse.json({ error: "Το αίτημα μετάφρασης δεν είναι έγκυρο. Πατήστε ξανά το κουμπί από το Studio." }, { status: 403 });
  }

  const settings = await client.fetch<{ translationGlossary?: { el?: string; en?: string }[] } | null>(
    `*[_id == $id][0]{ translationGlossary }`,
    { id: SHOP_SETTINGS_ID },
  );
  const extra = settings?.translationGlossary || [];
  const glossary = buildGlossary(extra);
  const extraNames = Object.fromEntries(extra.filter((t) => t.el && t.en).map((t) => [t.el!.trim(), t.en!.trim()]));

  const set: Record<string, unknown> = {};
  try {
    if (doc._type === "category") {
      if (doc.title && empty(doc.titleEn)) {
        const [t] = await translateTexts([doc.title.trim()], glossary);
        // Οι κατηγορίες γράφονται με κεφαλαία στο Studio: στα αγγλικά μόνο το πρώτο γράμμα κάθε λέξης
        set.titleEn = doc.title === doc.title.toUpperCase() ? t.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : t;
      }
    } else {
      if (doc.name && empty(doc.nameEn)) {
        set.nameEn = translateKnownName(doc.name, extraNames) ?? (await translateTexts([doc.name], glossary))[0];
      }
      if (doc.shortDescription && empty(doc.shortDescriptionEn)) {
        set.shortDescriptionEn = (await translateTexts([doc.shortDescription], glossary))[0];
      }
      if (Array.isArray(doc.longDescription) && doc.longDescription.length && empty(doc.longDescriptionEn)) {
        set.longDescriptionEn = await translateBlocks(doc.longDescription, glossary);
      }
      const variants = doc.variants || [];
      const todo = variants.filter((v) => v.variantTitle && empty(v.variantTitleEn));
      // Τίτλοι παραλλαγών που είναι μόνο διαστάσεις (π.χ. 20x28) δεν χρειάζονται μετάφραση
      const needsWords = todo.filter((v) => /[Α-Ωα-ωά-ώ]/.test(v.variantTitle!));
      if (needsWords.length) {
        const tr = await translateTexts(needsWords.map((v) => v.variantTitle!), glossary);
        const map = new Map(needsWords.map((v, i) => [v._key, tr[i]]));
        set.variants = variants.map((v) => (map.has(v._key) ? { ...v, variantTitleEn: map.get(v._key) } : v));
      }
    }
  } catch (err) {
    if (err instanceof DeepLError) return NextResponse.json({ error: err.message }, { status: 502 });
    console.error("translate error:", err);
    return NextResponse.json({ error: "Η μετάφραση απέτυχε. Δοκιμάστε ξανά." }, { status: 500 });
  }

  try {
    await client.patch(draftId).ifRevisionId(doc._rev).set(set).unset(["translateRequestedAt"]).commit();
  } catch {
    return NextResponse.json({ error: "Το έγγραφο άλλαξε στο μεταξύ. Πατήστε ξανά το κουμπί." }, { status: 409 });
  }
  return NextResponse.json({ ok: true, fields: Object.keys(set) });
}
