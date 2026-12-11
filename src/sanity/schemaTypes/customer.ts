import { defineField, defineType } from "sanity";

// Λογαριασμός πελάτη λιανικής. Ο κωδικός αποθηκεύεται μόνο ως hash.
export const customer = defineType({
  name: "customer",
  title: "Πελάτες",
  type: "document",
  fields: [
    defineField({ name: "email", title: "Email", type: "string", readOnly: true, validation: (Rule) => Rule.required().email() }),
    defineField({ name: "firstName", title: "Όνομα", type: "string" }),
    defineField({ name: "lastName", title: "Επώνυμο", type: "string" }),
    defineField({ name: "phone", title: "Τηλέφωνο", type: "string" }),
    defineField({
      name: "address",
      title: "Διεύθυνση Αποστολής",
      type: "object",
      fields: [
        { name: "street", title: "Οδός & Αριθμός", type: "string" },
        { name: "city", title: "Πόλη", type: "string" },
        { name: "zipCode", title: "Τ.Κ.", type: "string" },
        { name: "countryCode", title: "Κωδικός Χώρας", type: "string" },
      ],
    }),
    defineField({
      name: "locale",
      title: "Γλώσσα",
      type: "string",
      options: { list: [{ title: "Ελληνικά", value: "el" }, { title: "English", value: "en" }] },
    }),
    defineField({
      name: "disabled",
      title: "Απενεργοποιημένος",
      type: "boolean",
      initialValue: false,
      description: "Αν ενεργοποιηθεί, ο πελάτης δεν μπορεί να συνδεθεί (αποσυνδέεται αμέσως).",
    }),
    defineField({ name: "createdAt", title: "Ημερομηνία Εγγραφής", type: "datetime", readOnly: true }),
    defineField({ name: "passwordHash", title: "Password hash", type: "string", hidden: true, readOnly: true }),
    defineField({ name: "sessionVersion", title: "Session version", type: "number", hidden: true, readOnly: true }),
    defineField({ name: "resetTokenHash", title: "Reset token hash", type: "string", hidden: true, readOnly: true }),
    defineField({ name: "resetTokenExpires", title: "Reset token expires", type: "datetime", hidden: true, readOnly: true }),
  ],
  orderings: [{ title: "Νεότεροι πρώτα", name: "createdDesc", by: [{ field: "createdAt", direction: "desc" }] }],
  preview: {
    select: { first: "firstName", last: "lastName", email: "email", disabled: "disabled" },
    prepare: ({ first, last, email, disabled }) => ({
      title: `${[first, last].filter(Boolean).join(" ") || email}${disabled ? " (απενεργοποιημένος)" : ""}`,
      subtitle: email,
    }),
  },
});
