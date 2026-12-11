import { notFound } from "next/navigation";

// Κάθε άγνωστη διεύθυνση δείχνει τη σελίδα «δεν βρέθηκε» στη σωστή γλώσσα
export default function CatchAll() {
  notFound();
}
