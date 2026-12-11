import { Truck } from "lucide-react";

// Το κείμενο αλλάζει από το Studio → Ρυθμίσεις Καταστήματος
export default function PromoBanner({ text }: { text?: string | null }) {
  if (!text) return null;
  return (
    <div
      style={{
        backgroundColor: "#8c7851",
        color: "white",
        padding: "10px 20px",
        textAlign: "center",
        fontSize: "0.9rem",
        fontWeight: "600",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
        letterSpacing: "0.5px",
        boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
      }}
    >
      <Truck size={18} />
      <span>{text}</span>
    </div>
  );
}
