import Navbar from "@/components/Navbar/Navbar";
import MobileNavbar from "@/components/Navbar/MobileNavbar";
import Header from "@/components/Header/Header";
import Footer from "@/components/Footer/Footer";
import type { CategoryNode } from "@/lib/types";

// Η εμφάνιση (desktop ή κινητό) ελέγχεται από τα CSS των components,
// οπότε η σελίδα αποδίδεται κανονικά από τον server χωρίς «κρυφό» πρώτο render.
export default function ClientSideLayout({ children, categories }: { children: React.ReactNode; categories: CategoryNode[] }) {
  return (
    <div className="layout-container" style={{ display: "flex", minHeight: "100vh" }}>
      <Navbar categories={categories} />

      <div className="main-wrapper" style={{ display: "flex", flexDirection: "column", flex: 1, width: "100%" }}>
        <Header />
        <MobileNavbar categories={categories} />
        <main style={{ flex: 1 }}>{children}</main>
        <Footer />
      </div>
    </div>
  );
}
