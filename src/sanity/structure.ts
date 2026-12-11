import type { StructureResolver } from "sanity/structure";
import { SHOP_SETTINGS_ID } from "./schemaTypes/shopSettings";

export const structure: StructureResolver = (S) =>
  S.list()
    .title("T'ÁNAMA")
    .items([
      S.documentTypeListItem("product").title("Προϊόντα"),
      S.documentTypeListItem("category").title("Κατηγορίες"),
      S.divider(),
      S.listItem()
        .title("Παραγγελίες")
        .schemaType("order")
        .child(
          S.documentList()
            .title("Παραγγελίες")
            .schemaType("order")
            .filter('_type == "order" && status != "pending"')
            .defaultOrdering([{ field: "orderDate", direction: "desc" }]),
        ),
      S.listItem()
        .title("Μη ολοκληρωμένες πληρωμές")
        .schemaType("order")
        .child(
          S.documentList()
            .title("Αναμονή πληρωμής (εγκαταλελειμμένα ταμεία)")
            .schemaType("order")
            .filter('_type == "order" && status == "pending"')
            .defaultOrdering([{ field: "orderDate", direction: "desc" }]),
        ),
      S.documentTypeListItem("customer").title("Πελάτες"),
      S.divider(),
      S.documentTypeListItem("shippingZone").title("Ζώνες Αποστολής"),
      S.listItem()
        .title("Ρυθμίσεις Καταστήματος")
        .id(SHOP_SETTINGS_ID)
        .child(S.document().schemaType("shopSettings").documentId(SHOP_SETTINGS_ID).title("Ρυθμίσεις Καταστήματος")),
    ]);
