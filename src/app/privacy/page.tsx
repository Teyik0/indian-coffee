import { defineRoute } from "@teyik0/furin";
import type { ReactNode } from "react";
import { LegalText } from "../../components/legal-text";
import { site } from "../../content/site";
import type { Seller } from "../../lib/api";
import { getLegal, legalTextOf } from "../../lib/api";
import { pageHead } from "../../lib/head";

export const route = defineRoute("/privacy/")
  .config({ mode: "isr", revalidate: 60 })
  .loader(async () => ({ privacy: legalTextOf((await getLegal()).privacy) }))
  .head(() =>
    pageHead({
      description:
        "Les données que traite Indian Coffee, pourquoi, et ce que votre visite transmet.",
      image: "/public/cover.webp",
      path: "/privacy",
      title: "Politique de confidentialité · Indian Coffee",
    })
  )
  .page(({ contact: { email }, privacy, seller }) =>
    privacy ? (
      <article className="mx-auto max-w-3xl px-5 py-16 lg:px-8">
        <p className="eyebrow text-primary">Vos données</p>
        <h1 className="mt-3 font-display text-title">
          Politique de confidentialité
        </h1>
        <LegalText text={privacy} />
        <VisitSection>
          <li>
            <strong>À votre navigateur</strong> : votre panier reste sur votre
            appareil, dans son stockage local, jusqu’à ce que vous le vidiez ou
            que la commande soit payée. Le site ne dépose aucun cookie.
          </li>
        </VisitSection>
      </article>
    ) : (
      <SiteOnlyPolicy email={email} seller={seller} />
    )
  );

/** While the merchant has no policy in Rechop: the site asks for nothing. */
const SiteOnlyPolicy = ({
  email,
  seller,
}: {
  email: string;
  seller: Seller | null;
}) => (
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
        {seller ? `${seller.legalName} (${site.name})` : site.name}. Pour toute
        question relative à vos données :{" "}
        <a className="underline underline-offset-2" href={`mailto:${email}`}>
          {email}
        </a>
        .
      </p>
    </section>

    <VisitSection />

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
);

/** What a visit of the site sends, and to whom: Rechop's policy does not say it. */
const VisitSection = ({ children }: { children?: ReactNode }) => (
  <section className="mt-10">
    <h2 className="font-display text-heading">
      Ce que votre visite du site transmet
    </h2>
    <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-muted-foreground">
      <li>
        <strong>À Hetzner</strong>, notre hébergeur, et{" "}
        <strong>à Cloudflare</strong>, le réseau qui protège le site : votre
        adresse IP et les pages demandées, pour afficher le site et le garder
        sûr (intérêt légitime, article 6.1.f du RGPD). Le serveur est dans
        l’Union européenne. Cloudflare est une société américaine : des
        transferts hors de l’Union européenne peuvent avoir lieu, encadrés par
        les clauses contractuelles types.
      </li>
      <li>
        <strong>À Rechop</strong>, qui gère notre carte : votre adresse IP,
        quand votre navigateur charge la photo d’un plat ou une vidéo.
      </li>
      <li>
        <strong>À Google</strong> : sur la page Contact, la carte Google Maps se
        charge avec la page. Google reçoit alors votre adresse IP et peut
        utiliser ses propres traceurs.
      </li>
      {children}
    </ul>
  </section>
);
