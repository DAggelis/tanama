import { type SchemaTypeDefinition } from "sanity";
import { product } from "./product";
import { category } from "./category";
import { order } from "./order";
import { shippingZone } from "./shippingZone";
import { shopSettings } from "./shopSettings";
import { customer } from "./customer";

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [product, category, order, shippingZone, shopSettings, customer],
};
