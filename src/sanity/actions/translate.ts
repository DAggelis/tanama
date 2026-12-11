import { useState } from "react";
import { useClient, type DocumentActionComponent } from "sanity";
import { useToast } from "@sanity/ui";
import { apiVersion } from "../env";

const LABELS: Record<string, string> = {
  nameEn: "όνομα",
  shortDescriptionEn: "σύντομη περιγραφή",
  longDescriptionEn: "κύρια περιγραφή",
  variants: "παραλλαγές",
  titleEn: "τίτλος",
};

// «Μετάφραση στα αγγλικά (DeepL)»: συμπληρώνει μόνο τα κενά αγγλικά πεδία του προχείρου.
// Μετά ελέγχετε τις μεταφράσεις και πατάτε Publish.
export const TranslateAction: DocumentActionComponent = (props) => {
  const client = useClient({ apiVersion });
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const source = (props.draft || props.published) as Record<string, unknown> | null;

  return {
    label: busy ? "Μετάφραση…" : "Μετάφραση στα αγγλικά (DeepL)",
    tone: "primary",
    disabled: !source || busy,
    onHandle: async () => {
      if (!source) return;
      setBusy(true);
      try {
        const baseId = props.id.replace(/^drafts\./, "");
        const draftId = `drafts.${baseId}`;
        // 1. Το αίτημα γράφεται στο πρόχειρο (μόνο όποιος έχει πρόσβαση στο Studio μπορεί)
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { _rev, _updatedAt, ...rest } = source;
        await client.createIfNotExists({ ...rest, _id: draftId, _type: props.type });
        await client.patch(draftId).set({ translateRequestedAt: new Date().toISOString() }).commit();

        // 2. Ο server μεταφράζει με DeepL και γράφει τα αγγλικά στο πρόχειρο
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: baseId }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `Σφάλμα (${res.status})`);

        const fields = (data.fields as string[]) || [];
        toast.push({
          status: fields.length ? "success" : "info",
          title: fields.length ? `Μεταφράστηκε: ${fields.map((f) => LABELS[f] || f).join(", ")}` : "Όλα τα αγγλικά πεδία είναι ήδη συμπληρωμένα",
          description: fields.length ? "Ελέγξτε τα αγγλικά πεδία και πατήστε Publish." : "Για νέα μετάφραση, αδειάστε πρώτα το πεδίο.",
          duration: 6000,
        });
      } catch (err) {
        toast.push({ status: "error", title: "Η μετάφραση απέτυχε", description: (err as Error).message, duration: 8000 });
      } finally {
        setBusy(false);
        props.onComplete();
      }
    },
  };
};
