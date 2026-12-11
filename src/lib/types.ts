// Κοινοί τύποι δεδομένων του καταστήματος

export interface Variant {
  _key: string;
  variantTitle?: string;
  variantSku?: string;
  variantPrice?: number;
  variantWeight?: number;
  variantDimensions?: string;
  variantImageUrl?: string | null;
}

// Προϊόν σε λίστα (κάρτα, Quick View, αναζήτηση)
export interface ProductSummary {
  _id: string;
  title: string;
  slug: string;
  sku?: string;
  price?: number;
  weight?: number;
  theme?: string | null;
  shortDesc?: string;
  imageUrl?: string | null;
  variants?: Variant[];
}

// Πλήρες προϊόν (σελίδα προϊόντος)
export interface ProductDetail extends ProductSummary {
  category?: string;
  categorySlug?: string;
  dimensions?: string;
  longDesc?: unknown[];
  gallery?: string[];
}

export interface CategoryNode {
  _id: string;
  title: string;
  slug: string;
  subcategories?: CategoryNode[];
}

// Γραμμή καλαθιού όπως αποθηκεύεται στον browser.
// Οι τιμές εδώ είναι ΜΟΝΟ για εμφάνιση· ο server τις ξαναϋπολογίζει από το Sanity.
export interface CartItem {
  productId: string;
  variantKey?: string;
  title: string;
  slug?: string;
  price: number;
  imageUrl?: string | null;
  quantity: number;
}

export interface CartLineInput {
  productId: string;
  variantKey?: string;
  quantity: number;
}

export interface QuoteLine {
  productId: string;
  variantKey?: string;
  productName: string; // ελληνικό όνομα (για το Studio)
  displayName: string; // όπως το είδε ο πελάτης, στη γλώσσα του
  variantTitle?: string;
  sku?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  weight: number;
}

export interface Quote {
  lines: QuoteLine[];
  unavailable: { productId: string; variantKey?: string; reason: "productGone" | "variantGone" | "onRequest" }[];
  subtotal: number;
  shipping: number | null; // null = δεν αποστέλλουμε σε αυτή τη χώρα
  total: number;
  totalWeight: number;
  zoneTitle?: string;
  freeShippingOver?: number | null;
}
