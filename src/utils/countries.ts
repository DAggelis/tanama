// Χώρες του ταμείου (ελληνικά & αγγλικά ονόματα). Τα μεταφορικά ορίζονται στις «Ζώνες Αποστολής».
export const countriesList: { code: string; name: string; nameEn: string }[] = [
  { code: "GR", name: "Ελλάδα", nameEn: "Greece" },
  { code: "CY", name: "Κύπρος", nameEn: "Cyprus" },
  { code: "AL", name: "Αλβανία", nameEn: "Albania" },
  { code: "AT", name: "Αυστρία", nameEn: "Austria" },
  { code: "BE", name: "Βέλγιο", nameEn: "Belgium" },
  { code: "BG", name: "Βουλγαρία", nameEn: "Bulgaria" },
  { code: "FR", name: "Γαλλία", nameEn: "France" },
  { code: "DE", name: "Γερμανία", nameEn: "Germany" },
  { code: "GE", name: "Γεωργία", nameEn: "Georgia" },
  { code: "GB", name: "Μεγάλη Βρετανία", nameEn: "United Kingdom" },
  { code: "HU", name: "Ουγγαρία", nameEn: "Hungary" },
  { code: "UA", name: "Ουκρανία", nameEn: "Ukraine" },
  { code: "PL", name: "Πολωνία", nameEn: "Poland" },
  { code: "RO", name: "Ρουμανία", nameEn: "Romania" },
  { code: "RS", name: "Σερβία", nameEn: "Serbia" },
  { code: "SE", name: "Σουηδία", nameEn: "Sweden" },
  { code: "LT", name: "Λιθουανία", nameEn: "Lithuania" },
  { code: "MK", name: "Βόρεια Μακεδονία", nameEn: "North Macedonia" },
  { code: "FI", name: "Φινλανδία", nameEn: "Finland" },
  { code: "IT", name: "Ιταλία", nameEn: "Italy" },
  { code: "ES", name: "Ισπανία", nameEn: "Spain" },
  { code: "NL", name: "Ολλανδία", nameEn: "Netherlands" },
  { code: "RU", name: "Ρωσία", nameEn: "Russia" },
  { code: "IL", name: "Ισραήλ", nameEn: "Israel" },
  { code: "TR", name: "Τουρκία", nameEn: "Turkey" },
  { code: "EG", name: "Αίγυπτος", nameEn: "Egypt" },
  { code: "US", name: "Ηνωμένες Πολιτείες", nameEn: "United States" },
  { code: "CA", name: "Καναδάς", nameEn: "Canada" },
  { code: "AU", name: "Αυστραλία", nameEn: "Australia" },
  { code: "JP", name: "Ιαπωνία", nameEn: "Japan" },
  { code: "NZ", name: "Νέα Ζηλανδία", nameEn: "New Zealand" },
  { code: "ZA", name: "Νότια Αφρική", nameEn: "South Africa" },
];

export function countryName(code: string, locale: string): string {
  const c = countriesList.find((x) => x.code === code);
  return c ? (locale === "en" ? c.nameEn : c.name) : code;
}
