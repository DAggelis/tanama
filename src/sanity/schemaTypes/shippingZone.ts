import { defineArrayMember, defineField, defineType } from "sanity";

// Ζώνη αποστολής: ποιες χώρες καλύπτει και πόσο κοστίζει ανά βάρος.
// Όλες οι τιμές είναι τελικές (με ΦΠΑ), σε €.
export const shippingZone = defineType({
  name: "shippingZone",
  title: "Ζώνες Αποστολής",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Όνομα Ζώνης",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "countries",
      title: "Χώρες (κωδικοί 2 γραμμάτων)",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: { layout: "tags" },
      description: "π.χ. GR, CY, DE. Οι κωδικοί είναι ISO (Ελλάδα = GR, Γερμανία = DE, ΗΠΑ = US).",
      validation: (Rule) =>
        Rule.custom((list?: string[]) => {
          const bad = (list || []).filter((c) => !/^[A-Z]{2}$/.test(c));
          return bad.length ? `Μη έγκυροι κωδικοί: ${bad.join(", ")} (2 κεφαλαία λατινικά)` : true;
        }),
    }),
    defineField({
      name: "isDefault",
      title: "Προεπιλεγμένη ζώνη για όλες τις υπόλοιπες χώρες",
      type: "boolean",
      initialValue: false,
      description: "Ισχύει για όποια χώρα δεν ανήκει σε καμία άλλη ζώνη. Ενεργοποιήστε το σε μία μόνο ζώνη.",
    }),
    defineField({
      name: "freeShippingOver",
      title: "Δωρεάν αποστολή για αγορές από (€)",
      type: "number",
      description: "Αφήστε κενό αν δεν υπάρχει δωρεάν αποστολή σε αυτή τη ζώνη.",
      validation: (Rule) => Rule.min(0),
    }),
    defineField({
      name: "rates",
      title: "Κλίμακες Βάρους",
      type: "array",
      description: "Κάθε γραμμή: «έως τόσα γραμμάρια κοστίζει τόσο». Βάλτε τις από το μικρότερο βάρος στο μεγαλύτερο.",
      of: [
        defineArrayMember({
          type: "object",
          name: "rate",
          fields: [
            defineField({ name: "maxWeight", title: "Έως (gr)", type: "number", validation: (Rule) => Rule.required().min(1) }),
            defineField({ name: "price", title: "Κόστος (€)", type: "number", validation: (Rule) => Rule.required().min(0) }),
          ],
          preview: {
            select: { w: "maxWeight", p: "price" },
            prepare: ({ w, p }) => ({ title: `έως ${w ?? "?"} gr → ${p ?? "?"} €` }),
          },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),
    defineField({
      name: "extraPerKg",
      title: "Επιπλέον χρέωση ανά κιλό πάνω από την τελευταία κλίμακα (€)",
      type: "number",
      initialValue: 0,
      validation: (Rule) => Rule.min(0),
    }),
    defineField({
      name: "order",
      title: "Σειρά Εμφάνισης",
      type: "number",
    }),
  ],
  orderings: [{ title: "Σειρά", name: "orderAsc", by: [{ field: "order", direction: "asc" }] }],
  preview: {
    select: { title: "title", countries: "countries", isDefault: "isDefault" },
    prepare: ({ title, countries, isDefault }) => ({
      title,
      subtitle: isDefault ? "Όλες οι υπόλοιπες χώρες" : (countries || []).join(", "),
    }),
  },
});
