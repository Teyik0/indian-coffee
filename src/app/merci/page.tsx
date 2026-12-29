import { defineRoute } from "@teyik0/furin";
import { OrderPage } from "../../components/order";
import { pageHead } from "../../lib/head";
import { Thanks } from "./components/thanks";

export const route = defineRoute("/merci/")
  .config({ mode: "isr", revalidate: 60 })
  .head(() =>
    pageHead({
      description: "La confirmation de votre commande à emporter.",
      image: "/public/cover.webp",
      path: "/merci",
      private: true,
      title: "Merci · Indian Coffee",
    })
  )
  .page(({ contact }) => (
    <OrderPage eyebrow="À emporter" title="Merci">
      <Thanks phone={contact.phone} />
    </OrderPage>
  ));
