// Δημιουργεί στο Sanity τις αρχικές «Ζώνες Αποστολής» και τις «Ρυθμίσεις Καταστήματος»,
// με τις ίδιες τιμές που ίσχυαν στο ταμείο του παλιού site.
// Εκτέλεση μία φορά:  npm run seed:shipping
// Δεν αλλάζει ζώνες/ρυθμίσεις που υπάρχουν ήδη (createIfNotExists).
import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@sanity/client";

// Διαβάζει το .env.local χωρίς επιπλέον πακέτα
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

const client = createClient({ projectId, dataset, token, apiVersion: "2025-05-01", useCdn: false });

const rate = (maxWeight, price, i) => ({ _key: `r${i}`, _type: "rate", maxWeight, price });
const EUROPE = ["AT", "BE", "BG", "FR", "DE", "GE", "GB", "HU", "UA", "PL", "RO", "RS", "SE", "LT", "MK", "FI", "IT", "ES", "NL", "AL", "CY"];

const docs = [
  {
    _id: "shippingZone-greece",
    _type: "shippingZone",
    title: "Ελλάδα",
    countries: ["GR"],
    isDefault: false,
    freeShippingOver: 100,
    rates: [rate(500, 4, 1), rate(2000, 6, 2)],
    extraPerKg: 1.5,
    order: 1,
  },
  {
    _id: "shippingZone-europe",
    _type: "shippingZone",
    title: "Ευρώπη",
    countries: EUROPE,
    isDefault: false,
    rates: [rate(500, 12, 1), rate(1000, 16.5, 2), rate(2000, 24, 3)],
    extraPerKg: 4.5,
    order: 2,
  },
  {
    _id: "shippingZone-world",
    _type: "shippingZone",
    title: "Υπόλοιπος Κόσμος (ΗΠΑ, Καναδάς, Αυστραλία, Μέση Ανατολή κ.ά.)",
    countries: ["RU", "IL", "TR", "EG", "US", "CA", "AU", "JP", "NZ", "ZA"],
    isDefault: false,
    rates: [rate(500, 16.5, 1), rate(1000, 26, 2), rate(2000, 38, 3)],
    extraPerKg: 8.5,
    order: 3,
  },
  {
    _id: "shippingZone-other",
    _type: "shippingZone",
    title: "Λοιπές χώρες",
    isDefault: true,
    rates: [rate(30000, 20, 1)],
    extraPerKg: 0,
    order: 4,
  },
  {
    _id: "shopSettings",
    _type: "shopSettings",
    promoBannerText: "ΔΩΡΕΑΝ ΜΕΤΑΦΟΡΙΚΑ εντός Ελλάδας για αγορές άνω των 100€",
    packagingWeight: 0,
  },
];

const tx = client.transaction();
for (const d of docs) tx.createIfNotExists(d);
await tx.commit();
console.log(`✓ Έτοιμο: ${docs.length} έγγραφα (όσα υπήρχαν ήδη δεν άλλαξαν). Δείτε τα στο /studio.`);
