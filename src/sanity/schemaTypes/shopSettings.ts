import { defineField, defineType } from "sanity";

export const SHOP_SETTINGS_ID = "shopSettings";

// Ένα μοναδικό έγγραφο με γενικές ρυθμίσεις του καταστήματος
export const shopSettings = defineType({
  name: "shopSettings",
  title: "Ρυθμίσεις Καταστήματος",
  type: "document",
  fields: [
    defineField({
      name: "promoBannerText",
      title: "Κείμενο μπάρας προσφοράς (αρχική σελίδα)",
      type: "string",
      description: "Αφήστε κενό για να κρυφτεί η μπάρα.",
      initialValue: "ΔΩΡΕΑΝ ΜΕΤΑΦΟΡΙΚΑ εντός Ελλάδας για αγορές άνω των 100€",
    }),
    defineField({
      name: "promoBannerTextEn",
      title: "Κείμενο μπάρας προσφοράς (English)",
      type: "string",
      initialValue: "FREE SHIPPING within Greece on orders over €100",
    }),
    defineField({
      name: "packagingWeight",
      title: "Βάρος συσκευασίας (gr)",
      type: "number",
      description: "Προστίθεται στο βάρος κάθε παραγγελίας για τον υπολογισμό των μεταφορικών.",
      initialValue: 0,
      validation: (Rule) => Rule.min(0),
    }),
    defineField({
      name: "translationGlossary",
      title: "Γλωσσάριο μετάφρασης (DeepL)",
      type: "array",
      description:
        "Όροι που μεταφράζονται πάντα με τον ίδιο τρόπο από το κουμπί «Μετάφραση». Οι τύποι εικόνων και τα ονόματα των Αγίων του καταλόγου υπάρχουν ήδη· εδώ προσθέτετε νέους (π.χ. νέο Άγιο).",
      of: [
        {
          type: "object",
          name: "term",
          fields: [
            { name: "el", title: "Ελληνικά", type: "string", validation: (Rule) => Rule.required() },
            { name: "en", title: "English", type: "string", validation: (Rule) => Rule.required() },
          ],
          preview: { select: { el: "el", en: "en" }, prepare: ({ el, en }) => ({ title: `${el ?? ""} → ${en ?? ""}` }) },
        },
      ],
    }),
    defineField({
      name: "orderNotifyEmail",
      title: "Email ειδοποίησης για νέες παραγγελίες",
      type: "string",
      description: "Αν μείνει κενό, χρησιμοποιείται το ORDER_NOTIFY_EMAIL του .env.local.",
      validation: (Rule) => Rule.email(),
    }),
  ],
  preview: { prepare: () => ({ title: "Ρυθμίσεις Καταστήματος" }) },
});
