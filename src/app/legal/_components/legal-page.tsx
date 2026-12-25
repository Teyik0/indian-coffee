import type { ReactNode } from "react";
import { site } from "@/content/site";
import { telHref } from "@/lib/format";
import type { Seller } from "@/lib/rechop";

const wholeEuros = new Intl.NumberFormat("fr-FR", {
  currency: "EUR",
  maximumFractionDigits: 0,
  style: "currency",
});

const legalForm = ({ legalForm: form, shareCapital }: Seller) =>
  shareCapital === null
    ? form
    : `${form} au capital de ${wholeEuros.format(shareCapital)}`;

export function LegalPage({
  contact: { email, phone },
  seller,
}: {
  contact: { email: string; phone: string };
  seller: Seller | null;
}) {
  return (
    <article className="mx-auto max-w-3xl px-5 py-16 lg:px-8">
      <p className="eyebrow text-primary">Informations légales</p>
      <h1 className="mt-3 font-display text-title">Mentions légales</h1>

      <LegalSection title="Éditeur du site">
        <dl className="flex flex-col gap-3">
          <Fact label="Enseigne">{site.name}</Fact>
          {seller ? (
            <>
              <Fact label="Dénomination sociale">{seller.legalName}</Fact>
              <Fact label="Forme juridique">{legalForm(seller)}</Fact>
              <Fact label="Siège">
                {[seller.address.line1, seller.address.line2]
                  .filter(Boolean)
                  .join(", ")}
                , {seller.address.postalCode} {seller.address.city}
              </Fact>
              <Fact label="Immatriculation">
                {seller.registry}, SIREN {seller.siren}
              </Fact>
              <Fact label="TVA">
                {seller.vatNumber ??
                  "TVA non applicable, article 293 B du code général des impôts"}
              </Fact>
              <Fact label="Responsable de la publication">
                {seller.publisher}
              </Fact>
            </>
          ) : null}
          <Fact label="Téléphone">
            <a className="underline underline-offset-2" href={telHref(phone)}>
              {phone}
            </a>
          </Fact>
          <Fact label="Courriel">
            <a
              className="underline underline-offset-2"
              href={`mailto:${email}`}
            >
              {email}
            </a>
          </Fact>
        </dl>
      </LegalSection>

      <LegalSection title="Hébergement">
        <p>{site.host}</p>
      </LegalSection>

      <LegalSection title="Propriété intellectuelle">
        <p>
          Les textes, photographies et éléments graphiques présents sur ce site
          sont la propriété de l’éditeur, sauf mention contraire. Toute
          reproduction sans autorisation écrite est interdite.
        </p>
      </LegalSection>

      <LegalSection title="Prix">
        <p>
          Les prix de la carte sont exprimés en euros, toutes taxes comprises.
          Ils peuvent évoluer ; seuls les prix affichés en salle font foi.
        </p>
      </LegalSection>

      <LegalSection title="Allergènes">
        <p>
          Conformément au règlement (UE) n° 1169/2011, les informations
          relatives aux allergènes présents dans nos plats sont disponibles
          auprès de notre personnel.
        </p>
      </LegalSection>

      {seller ? (
        <LegalSection title="Médiation">
          <p>
            En cas de litige non résolu directement avec nous, vous pouvez
            saisir gratuitement le médiateur de la consommation :{" "}
            <a
              className="underline underline-offset-2"
              href={seller.mediator.url}
              rel="noreferrer"
              target="_blank"
            >
              {seller.mediator.name}
            </a>
            .
          </p>
        </LegalSection>
      ) : null}

      <LegalSection title="Données personnelles">
        <p>
          Elles sont décrites dans notre{" "}
          <a className="underline underline-offset-2" href="/privacy">
            politique de confidentialité
          </a>
          .
        </p>
      </LegalSection>
    </article>
  );
}

const LegalSection = ({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) => (
  <section className="mt-10">
    <h2 className="mb-3 font-display text-heading">{title}</h2>
    <div className="text-muted-foreground">{children}</div>
  </section>
);

const Fact = ({ children, label }: { children: ReactNode; label: string }) => (
  <div>
    <dt className="text-sm">{label}</dt>
    <dd className="text-foreground">{children}</dd>
  </div>
);
