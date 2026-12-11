// Υπολογισμός μεταφορικών. Οι ζώνες ορίζονται στο Sanity («Ζώνες Αποστολής»).
// Αν δεν έχει δημιουργηθεί καμία ζώνη ακόμη, ισχύουν οι DEFAULT_ZONES παρακάτω,
// που είναι ίδιες με τις τιμές που έβλεπαν οι πελάτες στο παλιό ταμείο.

export interface ShippingRate {
  maxWeight: number; // γραμμάρια
  price: number; // €
}

export interface ShippingZone {
  title: string;
  countries?: string[];
  isDefault?: boolean;
  freeShippingOver?: number | null;
  rates: ShippingRate[];
  extraPerKg?: number;
}

const EUROPE = ["AT", "BE", "BG", "FR", "DE", "GE", "GB", "HU", "UA", "PL", "RO", "RS", "SE", "LT", "MK", "FI", "IT", "ES", "NL", "AL", "CY"];

export const DEFAULT_ZONES: ShippingZone[] = [
  {
    title: "Ελλάδα",
    countries: ["GR"],
    freeShippingOver: 100,
    rates: [
      { maxWeight: 500, price: 4 },
      { maxWeight: 2000, price: 6 },
    ],
    extraPerKg: 1.5,
  },
  {
    title: "Ευρώπη",
    countries: EUROPE,
    rates: [
      { maxWeight: 500, price: 12 },
      { maxWeight: 1000, price: 16.5 },
      { maxWeight: 2000, price: 24 },
    ],
    extraPerKg: 4.5,
  },
  {
    title: "Υπόλοιπος Κόσμος (ΗΠΑ, Καναδάς, Αυστραλία, Μέση Ανατολή κ.ά.)",
    countries: ["RU", "IL", "TR", "EG", "US", "CA", "AU", "JP", "NZ", "ZA"],
    rates: [
      { maxWeight: 500, price: 16.5 },
      { maxWeight: 1000, price: 26 },
      { maxWeight: 2000, price: 38 },
    ],
    extraPerKg: 8.5,
  },
  {
    title: "Λοιπές χώρες",
    isDefault: true,
    rates: [{ maxWeight: 30000, price: 20 }],
    extraPerKg: 0,
  },
];

export function findZone(zones: ShippingZone[], countryCode: string): ShippingZone | null {
  const code = (countryCode || "").toUpperCase();
  return zones.find((z) => (z.countries || []).includes(code)) || zones.find((z) => z.isDefault) || null;
}

// Επιστρέφει το κόστος σε cents, ή null αν η χώρα δεν εξυπηρετείται.
export function shippingCents(zone: ShippingZone | null, weightGrams: number, subtotalCents: number): number | null {
  if (!zone) return null;
  const rates = [...(zone.rates || [])]
    .filter((r) => Number(r.maxWeight) > 0 && Number(r.price) >= 0)
    .sort((a, b) => a.maxWeight - b.maxWeight);
  if (rates.length === 0) return null;

  if (zone.freeShippingOver != null && zone.freeShippingOver > 0 && subtotalCents >= Math.round(zone.freeShippingOver * 100)) {
    return 0;
  }

  const weight = Math.max(0, weightGrams);
  const bracket = rates.find((r) => weight <= r.maxWeight);
  if (bracket) return Math.round(bracket.price * 100);

  // Πάνω από την τελευταία κλίμακα: + χρέωση ανά (αρχόμενο) κιλό
  const last = rates[rates.length - 1];
  const extraKg = Math.ceil((weight - last.maxWeight) / 1000);
  return Math.round(last.price * 100) + extraKg * Math.round((zone.extraPerKg || 0) * 100);
}
