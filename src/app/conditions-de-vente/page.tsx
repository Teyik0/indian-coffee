import { defineRoute } from "@teyik0/furin";
import { LegalText } from "../../components/legal-text";
import { getLegal, legalTextOf } from "../../lib/api";
import { pageHead } from "../../lib/head";

export const route = defineRoute("/conditions-de-vente/")
  .config({ mode: "isr", revalidate: 60 })
  .loader(async () => ({ terms: legalTextOf((await getLegal()).terms) }))
  .head(() =>
    pageHead({
      description:
        "Les conditions générales de vente des commandes à emporter d’Indian Coffee.",
      image: "/public/cover.webp",
      path: "/conditions-de-vente",
      title: "Conditions générales de vente · Indian Coffee",
    })
  )
  .page(({ terms }) => (
    <article className="mx-auto max-w-3xl px-5 py-16 lg:px-8">
      <p className="eyebrow text-primary">Commande à emporter</p>
      <h1 className="mt-3 font-display text-title">
        Conditions générales de vente
      </h1>
      {terms ? (
        <LegalText text={terms} />
      ) : (
        <p className="mt-6 text-lead text-muted-foreground">
          Le restaurant ne vend pas en ligne pour le moment : il n’a pas de
          conditions de vente à publier.
        </p>
      )}
    </article>
  ));
