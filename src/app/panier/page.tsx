import { defineRoute } from "@teyik0/furin";
import { OrderingClosed, OrderPage } from "../../components/order";
import { useOrdering } from "../../components/shop";
import { pageHead } from "../../lib/head";
import { Cart } from "./components/cart";

export const route = defineRoute("/panier/")
  .config({ mode: "isr", revalidate: 60 })
  .head(() =>
    pageHead({
      description: "Les plats que vous emportez, avec leurs prix.",
      image: "/public/cover.webp",
      path: "/panier",
      private: true,
      title: "Panier · Indian Coffee",
    })
  )
  .page(({ contact }) => (
    <OrderPage eyebrow="À emporter" title="Votre panier">
      <CartOrClosed phone={contact.phone} />
    </OrderPage>
  ));

function CartOrClosed({ phone }: { phone: string }) {
  const shop = useOrdering();
  return shop ? (
    <Cart ordering={shop.ordering} rechop={shop.rechop} />
  ) : (
    <OrderingClosed phone={phone} />
  );
}
