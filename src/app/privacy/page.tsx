import { defineRoute } from "@teyik0/furin";
import { site } from "../../content/site";
import { pageHead } from "../../lib/head";

export const route = defineRoute("/privacy/")
  .config({ mode: "isr", revalidate: 60 })
  .head(() =>
    pageHead({
      description:
        "Le site d’Indian Coffee ne demande aucune donnée personnelle. Ce que votre visite transmet malgré tout, et à qui.",
      image: "/public/cover.webp",
      path: "/privacy",
      title: "Politique de confidentialité · Indian Coffee",
    })
  )
  .page(({ contact: { email }, seller }) => (
    <article className="mx-auto max-w-3xl px-5 py-16 lg:px-8">
      <p className="eyebrow text-primary">Vos données</p>
      <h1 className="mt-3 font-display text-title">
        Politique de confidentialité
      </h1>
      <p className="mt-6 text-lead text-muted-foreground">
        Ce site présente la carte et les horaires du restaurant. Il n’a ni
        formulaire, ni compte, ni mesure d’audience, et ne dépose aucun cookie.
      </p>

      <section className="mt-12">
        <h2 className="font-display text-heading">Responsable du traitement</h2>
        <p className="mt-3 text-muted-foreground">
          {seller ? `${seller.legalName} (${site.name})` : site.name}. Pour
          toute question relative à vos données :{" "}
          <a className="underline underline-offset-2" href={`mailto:${email}`}>
            {email}
          </a>
          .
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-heading">
          Ce que votre visite transmet
        </h2>
        <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-muted-foreground">
          <li>
            <strong>À notre hébergeur, Vercel</strong> : votre adresse IP et les
            pages demandées, dans des journaux techniques qui servent à la
            sécurité du site (intérêt légitime, article 6.1.f du RGPD). Des
            transferts hors de l’Union européenne peuvent avoir lieu, encadrés
            par les clauses contractuelles types.
          </li>
          <li>
            <strong>À Rechop</strong>, qui gère notre carte : votre adresse IP,
            quand votre navigateur charge la photo d’un plat.
          </li>
          <li>
            <strong>À Google</strong> : sur la page Contact, la carte Google
            Maps se charge avec la page. Google reçoit alors votre adresse IP et
            peut utiliser ses propres traceurs.
          </li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-heading">
          Quand vous nous appelez ou nous écrivez
        </h2>
        <p className="mt-3 text-muted-foreground">
          Nous utilisons vos coordonnées pour vous répondre, et rien d’autre.
          Elles ne sont ni vendues ni louées, et ne servent à aucune publicité.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-heading">Vos droits</h2>
        <p className="mt-3 text-muted-foreground">
          Vous disposez d’un droit d’accès, de rectification, d’effacement, de
          limitation et d’opposition. Écrivez à{" "}
          <a className="underline underline-offset-2" href={`mailto:${email}`}>
            {email}
          </a>{" "}
          : nous répondons dans un délai d’un mois. Vous pouvez aussi introduire
          une réclamation auprès de la CNIL, sur{" "}
          <a
            className="underline underline-offset-2"
            href="https://www.cnil.fr"
            rel="noreferrer"
            target="_blank"
          >
            cnil.fr
          </a>
          .
        </p>
      </section>
    </article>
  ));
