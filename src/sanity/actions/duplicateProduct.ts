import { useState } from "react";
import { useClient, type DocumentActionComponent } from "sanity";
import { useRouter } from "sanity/router";
import { apiVersion } from "../env";

// «Αντίγραφο ως νέο προϊόν»: αντιγράφει τα πάντα εκτός από slug και SKU,
// ώστε να μη δημιουργούνται δύο προϊόντα με την ίδια διεύθυνση.
export const DuplicateProductAction: DocumentActionComponent = (props) => {
  const client = useClient({ apiVersion });
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const source = (props.draft || props.published) as Record<string, unknown> | null;

  return {
    label: busy ? "Δημιουργία…" : "Αντίγραφο ως νέο προϊόν",
    tone: "positive",
    disabled: !source || busy,
    onHandle: async () => {
      if (!source) return;
      setBusy(true);
      try {
        const id = crypto.randomUUID();
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { _id, _rev, _createdAt, _updatedAt, slug, sku, ...rest } = source;
        await client.create({
          ...rest,
          _id: `drafts.${id}`,
          _type: "product",
          name: `${(source.name as string) || "Προϊόν"} (Αντίγραφο)`,
        });
        router.navigateIntent("edit", { id, type: "product" });
      } catch (err) {
        alert(`Σφάλμα αντιγραφής: ${(err as Error).message}`);
      } finally {
        setBusy(false);
        props.onComplete();
      }
    },
  };
};
