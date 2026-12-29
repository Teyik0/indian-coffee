import { defineRoute } from "@teyik0/furin";
import { OrderingClosed, OrderPage } from "../../components/order";
import { useOrdering } from "../../components/shop";
import type { Profile } from "../../lib/api";
import { getProfile } from "../../lib/api";
import { pageHead } from "../../lib/head";
import { Checkout } from "./components/checkout";

export const route = defineRoute("/commande/")
  .config({ mode: "isr", revalidate: 60 })
  .loader(async () => {
    const { shipping } = await getProfile();
    return { store: { shipping } };
  })
  .head(() =>
    pageHead({
      description: "L’heure de retrait, vos coordonnées et le paiement.",
      image: "/public/cover.webp",
      path: "/commande",
      private: true,
      title: "Commande · Indian Coffee",
    })
  )
  .page(({ contact, store }) => (
    <OrderPage eyebrow="À emporter" title="Votre commande">
      <CheckoutOrClosed phone={contact.phone} store={store} />
    </OrderPage>
  ));

function CheckoutOrClosed({
  phone,
  store,
}: {
  phone: string;
  store: Pick<Profile, "shipping">;
}) {
  const shop = useOrdering();
  return shop ? (
    <Checkout ordering={shop.ordering} rechop={shop.rechop} store={store} />
  ) : (
    <OrderingClosed phone={phone} />
  );
}
