import "server-only";
import { NAME_TERMS, TYPE_TERMS } from "./glossary";

// Μετάφραση ελληνικά → αγγλικά με DeepL.
// Οι γνωστοί όροι (γλωσσάριο) αντικαθίστανται πριν φτάσουν στο DeepL και μένουν ως έχουν,
// ώστε να μεταφράζονται πάντα με τον ίδιο τρόπο.

export class DeepLError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const unescapeXml = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

export type Glossary = [string, string][];

export function buildGlossary(extra: { el?: string; en?: string }[] = []): Glossary {
  const all: Record<string, string> = { ...TYPE_TERMS, ...NAME_TERMS };
  for (const t of extra) if (t?.el?.trim() && t?.en?.trim()) all[t.el.trim()] = t.en.trim();
  // Οι μεγαλύτεροι όροι πρώτα («οβάλ μεταξοτυπία με πόδι» πριν από «οβάλ μεταξοτυπία»)
  return Object.entries(all).sort((a, b) => b[0].length - a[0].length);
}

// Κείμενο (ήδη escaped για XML) → οι όροι του γλωσσαρίου μέσα σε <x>…</x>, που το DeepL δεν μεταφράζει
function protect(xml: string, glossary: Glossary): string {
  let out = xml;
  for (const [el, en] of glossary) {
    const needle = escapeXml(el);
    if (!out.includes(needle)) continue;
    out = out.split(needle).join(`<x>${escapeXml(en)}</x>`);
  }
  return out;
}

async function callDeepL(xmlTexts: string[]): Promise<string[]> {
  const key = process.env.DEEPL_API_KEY;
  if (!key) throw new DeepLError("noKey", "Λείπει το DEEPL_API_KEY από τις μεταβλητές του site.");
  const base = process.env.DEEPL_BASE_URL || (key.endsWith(":fx") ? "https://api-free.deepl.com" : "https://api.deepl.com");

  const out: string[] = [];
  for (let i = 0; i < xmlTexts.length; i += 50) {
    const res = await fetch(`${base}/v2/translate`, {
      method: "POST",
      headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        text: xmlTexts.slice(i, i + 50),
        source_lang: "EL",
        target_lang: "EN-GB",
        tag_handling: "xml",
        ignore_tags: ["x"],
        preserve_formatting: true,
      }),
    });
    if (!res.ok) {
      const msg =
        res.status === 456
          ? "Εξαντλήθηκε το μηνιαίο όριο χαρακτήρων του DeepL."
          : res.status === 403
            ? "Το κλειδί DeepL δεν είναι σωστό."
            : res.status === 429
              ? "Πολλά αιτήματα στο DeepL. Δοκιμάστε ξανά σε λίγο."
              : `Σφάλμα DeepL (${res.status}).`;
      throw new DeepLError("deepl", msg);
    }
    const data = (await res.json()) as { translations: { text: string }[] };
    out.push(...data.translations.map((t) => t.text));
  }
  return out;
}

const cleanup = (xml: string) => unescapeXml(xml.replace(/<\/?x>/g, ""));

// Απλά κείμενα
export async function translateTexts(texts: string[], glossary: Glossary): Promise<string[]> {
  if (texts.length === 0) return [];
  const translated = await callDeepL(texts.map((t) => protect(escapeXml(t), glossary)));
  return translated.map(cleanup);
}

// ---------------- Portable Text (κύρια περιγραφή) ----------------

interface Span {
  _type: string;
  _key?: string;
  text?: string;
  marks?: string[];
}
interface Block {
  _type: string;
  _key?: string;
  children?: Span[];
  [k: string]: unknown;
}

// Κάθε block γίνεται ένα κείμενο με <s i="n">…</s> ανά span, ώστε να κρατηθούν
// τα έντονα, οι σύνδεσμοι κ.λπ. Ό,τι δεν είναι block (π.χ. εικόνες) μένει ως έχει.
export async function translateBlocks(blocks: Block[], glossary: Glossary): Promise<Block[]> {
  const idx: number[] = [];
  const texts: string[] = [];
  blocks.forEach((b, i) => {
    if (b._type !== "block" || !Array.isArray(b.children)) return;
    const xml = b.children.map((c, j) => `<s i="${j}">${protect(escapeXml(c.text || ""), glossary)}</s>`).join("");
    if (!b.children.some((c) => (c.text || "").trim())) return;
    idx.push(i);
    texts.push(xml);
  });
  const translated = texts.length ? await callDeepL(texts) : [];

  const out = blocks.map((b) => ({ ...b }));
  translated.forEach((xml, n) => {
    const i = idx[n];
    const orig = blocks[i].children || [];
    const spans: Span[] = [];
    const re = /<s i="(\d+)">([\s\S]*?)<\/s>/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(xml))) {
      const between = cleanup(xml.slice(last, m.index));
      const src = orig[Number(m[1])];
      if (src) {
        if (between && spans.length) spans[spans.length - 1].text += between;
        spans.push({ ...src, _key: `${src._key || "s"}en${spans.length}`, text: (spans.length ? "" : between) + cleanup(m[2]) });
      }
      last = re.lastIndex;
    }
    const tail = cleanup(xml.slice(last));
    if (spans.length) spans[spans.length - 1].text += tail;
    out[i] = {
      ...blocks[i],
      _key: `${blocks[i]._key || "b"}en`,
      children: spans.length ? spans : [{ _type: "span", _key: "s0en", text: cleanup(xml), marks: [] }],
    };
  });
  return out.map((b, i) => (idx.includes(i) ? b : { ...b, _key: `${b._key || "b"}en` }));
}
