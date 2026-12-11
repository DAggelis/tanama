import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  poweredByHeader: false,
  // Τα λάθη TypeScript ΔΕΝ αγνοούνται: αν κάτι σπάσει, το build σταματά
  // πριν ανέβει χαλασμένη έκδοση στο Vercel.
};

export default withNextIntl(nextConfig);
