// Περνάει τις αγγλικές μεταφράσεις (translations/translations-en.json) στο Sanity.
//
//   npm run translations              → μόνο έλεγχος, δεν αλλάζει τίποτα
//   npm run translations -- --apply   → γράφει τα αγγλικά πεδία
//
// Γράφει ΜΟΝΟ σε αγγλικά πεδία που είναι κενά (nameEn, shortDescriptionEn, longDescriptionEn, titleEn).
// Ό,τι έχεις ήδη γράψει στα αγγλικά δεν αλλάζει. Τα ελληνικά δεν αγγίζονται.
//
// Προαιρετικά: --fix-greek διορθώνει και μερικά λάθη στα ελληνικά κείμενα
// (π.χ. «{variation}», «χεροποίητη», «Φιλοξενεία»). Δείχνει πρώτα τι θα αλλάξει.
import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@sanity/client";

if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const { NEXT_PUBLIC_SANITY_PROJECT_ID: projectId, NEXT_PUBLIC_SANITY_DATASET: dataset, SANITY_API_WRITE_TOKEN: token } = process.env;
if (!projectId || !dataset || !token) {
  console.error("Λείπουν NEXT_PUBLIC_SANITY_PROJECT_ID, NEXT_PUBLIC_SANITY_DATASET ή SANITY_API_WRITE_TOKEN από το .env.local");
  process.exit(1);
}
const APPLY = process.argv.includes("--apply");
const FIX_GREEK = process.argv.includes("--fix-greek");
const client = createClient({ projectId, dataset, token, apiVersion: "2025-05-01", useCdn: false, perspective: "raw" });
const data = JSON.parse(readFileSync("translations/translations-en.json", "utf8"));

const isEmpty = (v) => v == null || v === "" || (Array.isArray(v) && v.length === 0);

// ---------------- Αγγλικά ----------------
const items = [...data.products, ...data.categories];
const ids = items.flatMap((i) => [i._id, `drafts.${i._id}`]);
const current = await client.fetch(`*[_id in $ids]{ _id, nameEn, shortDescriptionEn, longDescriptionEn, titleEn }`, { ids });
const byId = new Map(current.map((d) => [d._id, d]));

const patches = [];
let fields = 0, kept = 0, missingDocs = 0;
for (const item of items) {
  const { _id, ...en } = item;
  for (const id of [_id, `drafts.${_id}`]) {
    const doc = byId.get(id);
    if (!doc) {
      if (id === _id) missingDocs++;
      continue;
    }
    const set = {};
    for (const [k, v] of Object.entries(en)) {
      if (isEmpty(doc[k])) set[k] = v;
      else kept++;
    }
    if (Object.keys(set).length) {
      patches.push({ id, set });
      fields += Object.keys(set).length;
    }
  }
}
console.log(`Αγγλικά: ${fields} πεδία θα γραφτούν σε ${patches.length} έγγραφα. ${kept} πεδία έχουν ήδη αγγλικά και μένουν ως έχουν.`);
if (missingDocs) console.log(`(${missingDocs} έγγραφα του αρχείου δεν υπάρχουν πια στο Sanity και παραλείπονται.)`);

// ---------------- Διορθώσεις ελληνικών (προαιρετικά) ----------------
const greekPatches = [];
if (FIX_GREEK) {
  const prods = await client.fetch(`*[_type == "product" && !(_id in path("drafts.**"))]{ _id, name, shortDescription, longDescription }`);
  const simple = [
    ["χεροποίητη", "χειροποίητη"],
    ["Φιλοξενεία", "Φιλοξενία"],
    ["τρισδιάσταστη", "τρισδιάστατη"],
    ["κατρόπωσε", "κατατρόπωσε"],
    ["που αποτελεί είναι μία", "που είναι μία"],
    ["τον Θείο Βρέφος", "το Θείο Βρέφος"],
    ["Εμμανουήλ,.", "Εμμανουήλ."],
    ["Αγία Ιουστίνα:", "Αγία Ιουστίνη:"],
    ["Η ποιότητα της {variation}", "Η ποιότητα της κατασκευής"],
  ];
  const fix = (text, type) => {
    let t = text;
    for (const [a, b] of simple) t = t.split(a).join(b);
    return t.split("{variation}").join(type);
  };
  for (const p of prods) {
    const type = (p.name || "").split(/\s*-\s*/).pop().replace("χεροποίητη", "χειροποίητη");
    const set = {};
    const name = fix(p.name || "", type);
    if (name !== p.name) set.name = name;
    if (p.shortDescription) {
      const s = fix(p.shortDescription, type);
      if (s !== p.shortDescription) set.shortDescription = s;
    }
    if (Array.isArray(p.longDescription)) {
      let changed = false;
      const blocks = p.longDescription.map((b) =>
        b._type !== "block"
          ? b
          : {
              ...b,
              children: (b.children || []).map((c) => {
                if (typeof c.text !== "string") return c;
                const t = fix(c.text, type);
                if (t !== c.text) changed = true;
                return { ...c, text: t };
              }),
            },
      );
      if (changed) set.longDescription = blocks;
    }
    if (Object.keys(set).length) {
      greekPatches.push({ id: p._id, set });
      console.log(`  ✎ ${p.name}${set.name ? `  →  ${set.name}` : ""}  [${Object.keys(set).join(", ")}]`);
    }
  }
  console.log(`Ελληνικά: ${greekPatches.length} προϊόντα θα διορθωθούν.`);
}

if (!APPLY) {
  console.log("\nΔεν άλλαξε τίποτα. Για να γραφτούν στο Sanity τρέξε ξανά με  -- --apply");
  process.exit(0);
}

const all = [...patches, ...greekPatches];
for (let i = 0; i < all.length; i += 50) {
  const tx = client.transaction();
  for (const p of all.slice(i, i + 50)) tx.patch(p.id, (patch) => patch.set(p.set));
  await tx.commit();
  console.log(`  ✓ ${Math.min(i + 50, all.length)}/${all.length}`);
}
console.log("Έτοιμο. Οι αλλαγές φαίνονται στο site σε 1–2 λεπτά.");
