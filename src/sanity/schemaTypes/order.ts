import { defineField, defineType } from "sanity";

// Τα ονόματα πεδίων του παλιού schema μένουν ίδια. Τα νέα πεδία είναι μόνο προσθήκες.
export const ORDER_STATUSES = [
  { title: "Αναμονή πληρωμής 💳", value: "pending" },
  { title: "Σε επεξεργασία ⏳", value: "processing" },
  { title: "Απεστάλη 🚚", value: "shipped" },
  { title: "Παραδόθηκε ✅", value: "delivered" },
  { title: "Ακυρώθηκε ❌", value: "cancelled" },
];

export const order = defineType({
  name: "order",
  title: "Παραγγελίες",
  type: "document",
  groups: [
    { name: "main", title: "Παραγγελία", default: true },
    { name: "payment", title: "Πληρωμή" },
  ],
  fields: [
    // --- ΣΤΟΙΧΕΙΑ ΠΑΡΑΓΓΕΛΙΑΣ ---
    defineField({ name: "orderNumber", title: "Αριθμός Παραγγελίας", type: "string", readOnly: true, group: "main" }),
    defineField({
      name: "orderDate",
      title: "Ημερομηνία Παραγγελίας",
      type: "datetime",
      initialValue: () => new Date().toISOString(),
      readOnly: true,
      group: "main",
    }),
    defineField({
      name: "status",
      title: "Κατάσταση Παραγγελίας",
      type: "string",
      options: { list: ORDER_STATUSES, layout: "radio" },
      initialValue: "processing",
      group: "main",
    }),
    defineField({
      name: "trackingNumber",
      title: "Αριθμός Αποστολής (Tracking)",
      type: "string",
      description: "Εισάγετε τον κωδικό της μεταφορικής μόλις γίνει η αποστολή.",
      group: "main",
    }),

    // --- ΣΤΟΙΧΕΙΑ ΠΕΛΑΤΗ ---
    defineField({
      name: "customer",
      title: "Λογαριασμός Πελάτη",
      type: "reference",
      to: [{ type: "customer" }],
      readOnly: true,
      description: "Κενό αν η αγορά έγινε χωρίς λογαριασμό.",
      group: "main",
    }),
    defineField({
      name: "locale",
      title: "Γλώσσα",
      type: "string",
      options: { list: [{ title: "Ελληνικά", value: "el" }, { title: "English", value: "en" }] },
      readOnly: true,
      group: "main",
    }),
    defineField({ name: "customerName", title: "Ονοματεπώνυμο Πελάτη", type: "string", group: "main" }),
    defineField({ name: "email", title: "Email", type: "string", group: "main" }),
    defineField({ name: "phone", title: "Τηλέφωνο", type: "string", group: "main" }),

    // --- ΔΙΕΥΘΥΝΣΗ ΑΠΟΣΤΟΛΗΣ ---
    defineField({
      name: "shippingAddress",
      title: "Διεύθυνση Αποστολής",
      type: "object",
      group: "main",
      fields: [
        { name: "street", title: "Οδός & Αριθμός", type: "string" },
        { name: "city", title: "Πόλη", type: "string" },
        { name: "zipCode", title: "Τ.Κ.", type: "string" },
        { name: "country", title: "Χώρα", type: "string", initialValue: "Ελλάδα" },
        { name: "countryCode", title: "Κωδικός Χώρας", type: "string", readOnly: true },
      ],
    }),

    // --- ΠΡΟΪΟΝΤΑ ---
    defineField({
      name: "items",
      title: "Προϊόντα Παραγγελίας",
      type: "array",
      group: "main",
      of: [
        {
          type: "object",
          fields: [
            { name: "productName", title: "Προϊόν", type: "string" },
            { name: "variantTitle", title: "Παραλλαγή", type: "string" },
            { name: "sku", title: "SKU", type: "string" },
            { name: "quantity", title: "Ποσότητα", type: "number" },
            { name: "price", title: "Τιμή Μονάδας", type: "number" },
            { name: "lineTotal", title: "Σύνολο Γραμμής", type: "number" },
            { name: "productId", title: "ID Προϊόντος", type: "string", hidden: true },
            { name: "variantKey", title: "Κλειδί Παραλλαγής", type: "string", hidden: true },
          ],
          preview: {
            select: { name: "productName", variant: "variantTitle", qty: "quantity", sku: "sku", total: "lineTotal" },
            prepare: ({ name, variant, qty, sku, total }) => ({
              title: `${qty ?? 1} × ${name ?? ""}${variant ? ` (${variant})` : ""}`,
              subtitle: [sku && `SKU: ${sku}`, total != null && `${Number(total).toFixed(2)} €`].filter(Boolean).join(" · "),
            }),
          },
        },
      ],
    }),

    // --- ΟΙΚΟΝΟΜΙΚΑ ---
    defineField({ name: "subtotal", title: "Αξία Προϊόντων (€)", type: "number", readOnly: true, group: "main" }),
    defineField({ name: "shippingCost", title: "Μεταφορικά (€)", type: "number", readOnly: true, group: "main" }),
    defineField({ name: "totalPrice", title: "Συνολικό Ποσό (€)", type: "number", group: "main" }),
    defineField({ name: "totalWeight", title: "Βάρος Αποστολής (gr)", type: "number", readOnly: true, group: "main" }),
    defineField({
      name: "notes",
      title: "Σημειώσεις Παραγγελίας",
      type: "text",
      description: "Προαιρετικές σημειώσεις από τον πελάτη ή για εσωτερική χρήση.",
      group: "main",
    }),

    // --- ΠΛΗΡΩΜΗ ---
    defineField({ name: "paymentIntentId", title: "Stripe Payment ID", type: "string", readOnly: true, group: "payment" }),
    defineField({ name: "paidAt", title: "Ημερομηνία Πληρωμής", type: "datetime", readOnly: true, group: "payment" }),
  ],
  orderings: [{ title: "Νεότερες πρώτα", name: "dateDesc", by: [{ field: "orderDate", direction: "desc" }] }],
  preview: {
    select: { title: "customerName", subtitle: "orderNumber", status: "status", total: "totalPrice" },
    prepare({ title, subtitle, status, total }) {
      const statusMap: Record<string, string> = {
        pending: "💳",
        processing: "⏳",
        shipped: "🚚",
        delivered: "✅",
        cancelled: "❌",
      };
      return {
        title: `${title ?? ""} ${statusMap[status] || ""}`,
        subtitle: `#${subtitle ?? ""}${total != null ? ` · ${Number(total).toFixed(2)} €` : ""}`,
      };
    },
  },
});
