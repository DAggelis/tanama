"use client";

import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { cloudinaryAssetSourcePlugin } from "sanity-plugin-cloudinary";
import { media } from "sanity-plugin-media";

import { apiVersion, dataset, projectId } from "./src/sanity/env";
import { schema } from "./src/sanity/schemaTypes";
import { structure } from "./src/sanity/structure";
import { DuplicateProductAction } from "./src/sanity/actions/duplicateProduct";
import { TranslateAction } from "./src/sanity/actions/translate";

const singletonTypes = new Set(["shopSettings"]);

export default defineConfig({
  name: "default",
  title: "T'ÁNAMA",
  basePath: "/studio",
  projectId,
  dataset,
  schema: {
    types: schema.types,
    // Οι ρυθμίσεις υπάρχουν μία φορά: δεν εμφανίζονται στο «+ Νέο έγγραφο»
    templates: (templates) => templates.filter(({ schemaType }) => !singletonTypes.has(schemaType)),
  },
  document: {
    actions: (prev, context) => {
      if (singletonTypes.has(context.schemaType)) {
        return prev.filter(({ action }) => action && ["publish", "discardChanges", "restore"].includes(action));
      }
      if (context.schemaType === "product") return [...prev, TranslateAction, DuplicateProductAction];
      if (context.schemaType === "category") return [...prev, TranslateAction];
      return prev;
    },
  },
  plugins: [
    structureTool({ structure }),
    visionTool({ defaultApiVersion: apiVersion }),
    cloudinaryAssetSourcePlugin(),
    media(),
  ],
});
