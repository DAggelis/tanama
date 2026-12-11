// Σταθερές μεταφράσεις όρων: τύποι εικόνων και ονόματα Αγίων/παραστάσεων.
// Ίδιες με τη μαζική μετάφραση, ώστε τα νέα προϊόντα να ταιριάζουν με τα παλιά.
// Επιπλέον όροι προστίθενται από το Studio → Ρυθμίσεις Καταστήματος → Γλωσσάριο.

export const TYPE_TERMS: Record<string, string> = {
  "ένσκαπτη μεταξοτυπία με όψη Στυλβωτού Χρυσού": "carved silkscreen icon with burnished gold finish",
  "ένσκαπτη μεταξοτυπία": "carved silkscreen icon",
  "χειροποίητη πελεκητή κρεμαστή μεταξοτυπία": "handmade chiseled-wood hanging silkscreen icon",
  "χειροποίητη πελεκητή μεταξοτυπία με μαγνητάκι": "handmade chiseled-wood silkscreen icon magnet",
  "χειροποίητη πελεκητή μεταξοτυπία": "handmade chiseled-wood silkscreen icon",
  "χειροποίητη επίπεδη μεταξοτυπία": "handmade flat silkscreen icon",
  "χειροποίητη επιτραπέζια κυρτή μεταξοτυπία": "handmade curved tabletop silkscreen icon",
  "χειροποίητη κρεμαστή μεταξοτυπία": "handmade hanging silkscreen icon",
  "χειροποίητη μεταξοτυπία με μαγνητάκι": "handmade silkscreen icon magnet",
  "χειροποίητη οβάλ κρεμαστή μεταξοτυπία": "handmade oval hanging silkscreen icon",
  "χειροποίητη οβάλ μεταξοτυπία με πόδι": "handmade oval silkscreen icon with stand",
  "χειροποίητη οβάλ μεταξοτυπία με μαγνητάκι": "handmade oval silkscreen icon magnet",
  "χειροποίητη οβάλ μεταξοτυπία": "handmade oval silkscreen icon",
  "χειροποίητη μεταξοτυπία με Τρέσα": "handmade silkscreen icon with braided trim",
  "χειροποίητη μεταξοτυπία σε πάπυρο με μαγνητάκι": "handmade silkscreen icon magnet on papyrus",
  "χειροποίητη τρισδιάστατη μεταξοτυπία": "handmade 3D silkscreen icon",
  "χειροποίητη επίπεδη χρυσοτυπία": "handmade flat gold foil icon",
  "χειροποίητη οβάλ χρυσοτυπία": "handmade oval gold foil icon",
  "οβάλ χρυσοτυπία": "oval gold foil icon",
};

export const NAME_TERMS: Record<string, string> = {
  "Άγιοι Κωνσταντίνος και Ελένη": "Saints Constantine and Helen",
  "Άγιος Ελευθέριος": "Saint Eleftherios",
  "Άγιος Πέτρος": "Saint Peter",
  "Άγιος Παύλος": "Saint Paul",
  "Αγία Αδαμαντίνη": "Saint Adamantini",
  "Αγία Αθανασία": "Saint Athanasia",
  "Αγία Αθηνά": "Saint Athena",
  "Αγία Αικατερίνη": "Saint Catherine",
  "Αγία Αργυρή η Νεομάρτυς": "Saint Argyri the New Martyr",
  "Αγία Βέρα": "Saint Vera",
  "Αγία Ειρήνη η Μεγαλομάρτυς": "Saint Irene the Great Martyr",
  "Αγία Ελένη": "Saint Helen",
  "Αγία Ευφροσύνη": "Saint Euphrosyne",
  "Αγία Ιουστίνη": "Saint Justina",
  "Αγία Μαρία η Αιγυπτία": "Saint Mary of Egypt",
  "Αγία Οικογένεια": "Holy Family",
  "Αγία Τριάδα": "Holy Trinity",
  "Φιλοξενία του Αβραάμ": "Hospitality of Abraham",
  "Ανάσταση του Κυρίου": "Resurrection of Christ",
  "Παναγία Γλυκοφιλούσα": "Virgin Mary Glykophilousa",
  "Παναγία Φοβερά Προστασία": "Virgin Mary Fovera Prostasia",
  "Σύναξη των Αγίων Κρήτης": "Synaxis of the Saints of Crete",
  "Τρεις Ιεράρχες": "Three Holy Hierarchs",
  "Χριστός Εμμανουήλ": "Christ Emmanuel",
  "Χριστός Ευλογών": "Christ Blessing",
  "Χριστός Μέγας Αρχιερεύς": "Christ the Great High Priest",
  "Χριστός Προσευχόμενος": "Christ Praying",
};

const SMALL = new Set(["with", "on", "of", "and", "the"]);
export function titleCase(s: string): string {
  return s
    .split(" ")
    .map((w, i) => (i > 0 && SMALL.has(w) ? w : w.split("-").map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join("-")))
    .join(" ");
}

// Όνομα της μορφής «Άγιος Χ - τύπος»: μεταφράζεται χωρίς DeepL αν όλα τα κομμάτια είναι γνωστά
export function translateKnownName(name: string, extra: Record<string, string> = {}): string | null {
  const names = { ...NAME_TERMS, ...extra };
  const parts = name.split(/\s+-\s*|\s*-\s+/).map((p) => p.trim().replace("χεροποίητη", "χειροποίητη"));
  if (parts.length < 2) return null;
  const type = TYPE_TERMS[parts[parts.length - 1]];
  const subjects = parts.slice(0, -1).map((p) => names[p]);
  if (!type || subjects.some((s) => !s)) return null;
  return [...subjects, titleCase(type)].join(" – ");
}
