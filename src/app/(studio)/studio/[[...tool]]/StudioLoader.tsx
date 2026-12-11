"use client";

import dynamic from "next/dynamic";

// Το Studio τρέχει μόνο στον browser (στον server δεν υπάρχει window)
const Studio = dynamic(() => import("./Studio"), {
  ssr: false,
  loading: () => <div style={{ padding: 40, fontFamily: "sans-serif" }}>Φόρτωση Studio…</div>,
});

export default function StudioLoader() {
  return <Studio />;
}
