import "server-only";
import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "../env";

// Όλα τα δεδομένα του site διαβάζονται ΜΟΝΟ από τον server.
// Το "server-only" σπάει το build αν κάποιος εισάγει αυτό το αρχείο σε client component.

// Για τις σελίδες: γρήγορο CDN, ανανεώνεται κάθε λίγα λεπτά
export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: true,
  perspective: "published",
});

// Για ταμείο/παραγγελίες: πάντα φρέσκα δεδομένα (τιμές), χωρίς CDN
export const freshClient = client.withConfig({ useCdn: false });

// Για εγγραφή παραγγελιών. Χρειάζεται SANITY_API_WRITE_TOKEN στο .env.local
export function writeClient() {
  const token = process.env.SANITY_API_WRITE_TOKEN;
  if (!token) throw new Error("Missing environment variable: SANITY_API_WRITE_TOKEN");
  return client.withConfig({ useCdn: false, token, perspective: "raw" });
}
