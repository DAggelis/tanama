import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Οι εικόνες έρχονται ήδη σε σωστό μέγεθος από το CDN του Sanity (sized()),
      // οπότε το απλό <img> είναι σκόπιμο.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "tests/**"]),
]);

export default eslintConfig;
