import { Link } from "@teyik0/furin/link";
import { site } from "../content/site";
import type { Place } from "../lib/api";
import { telHref } from "../lib/format";
import { WeekHours } from "./opening-hours";

const socials = [
  { href: site.instagramUrl, label: "Instagram" },
  { href: site.facebookUrl, label: "Facebook" },
];

export function SiteFooter({
  contact: { email, phone },
  hasTerms,
  place,
}: {
  contact: { email: string; phone: string };
  /** Whether the merchant published terms of sale in Rechop. */
  hasTerms: boolean;
  place: Place | null;
}) {
  return (
    <footer className="madras-footer grain relative mt-24 overflow-hidden bg-tamarind pb-24 text-paper lg:pb-0">
      <p aria-hidden className="madras-footer-mark">
        IC
      </p>
      <div className="relative mx-auto grid max-w-[90rem] gap-12 px-5 py-20 md:grid-cols-[1.3fr_1fr_1fr_1fr] lg:px-8">
        <div className="flex max-w-md flex-col gap-4">
          <div className="flex items-center gap-3">
            <img
              alt=""
              className="size-12 rounded-full"
              height={56}
              loading="lazy"
              src="/public/optimized/indian-coffee-logo-96.webp"
              width={56}
            />
            <p className="font-display text-3xl">{site.name}</p>
          </div>
          <p className="text-paper/75">{site.tagline}</p>
          <ul className="mt-2 flex gap-4">
            {socials.map((social) => (
              <li key={social.label}>
                <a
                  aria-label={social.label}
                  className="flex size-11 items-center justify-center rounded-full border border-paper/30 text-paper transition-colors hover:border-saffron hover:bg-saffron hover:text-tamarind focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-saffron"
                  href={social.href}
                  rel="noreferrer me"
                  target="_blank"
                >
                  {social.label === "Instagram" ? (
                    <InstagramIcon />
                  ) : (
                    <span aria-hidden className="text-sm font-semibold">
                      f
                    </span>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <p className="eyebrow text-saffron">Nous trouver</p>
          {place?.address ? (
            <address className="text-paper/80 not-italic">
              {place.address.line1}
              <br />
              {place.address.postalCode} {place.address.city}
            </address>
          ) : null}
          <a className="hover:text-saffron" href={telHref(phone)}>
            {phone}
          </a>
          <a className="hover:text-saffron" href={`mailto:${email}`}>
            {email}
          </a>
        </div>

        <div className="flex flex-col gap-3">
          <p className="eyebrow text-saffron">Horaires</p>
          {place ? (
            <WeekHours
              className="text-sm text-paper/80"
              place={place}
              todayClassName="font-semibold text-paper"
            />
          ) : (
            <p className="text-sm text-paper/80">Par téléphone.</p>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <p className="eyebrow text-saffron">Explorer</p>
          <Link className="hover:text-saffron" to="/menu">
            La carte
          </Link>
          <Link className="hover:text-saffron" to="/galerie">
            Galerie
          </Link>
          <Link className="hover:text-saffron" to="/contact">
            Contact et accès
          </Link>
          <Link className="hover:text-saffron" to="/legal">
            Mentions légales
          </Link>
          <Link className="hover:text-saffron" to="/privacy">
            Confidentialité
          </Link>
          {hasTerms ? (
            <Link className="hover:text-saffron" to="/conditions-de-vente">
              Conditions de vente
            </Link>
          ) : null}
        </div>
      </div>

      <div className="relative flex flex-col justify-between gap-2 border-t border-paper/15 px-5 py-5 text-xs tracking-[0.12em] text-paper/60 uppercase sm:flex-row lg:px-8">
        <span>© {site.name}</span>
        <span>Photos non contractuelles</span>
        <span>Savigny-le-Temple · Sri Lanka</span>
      </div>
    </footer>
  );
}

function InstagramIcon() {
  return (
    <svg aria-hidden="true" className="size-6" fill="none" viewBox="0 0 24 24">
      <rect
        height="17"
        rx="5"
        stroke="currentColor"
        strokeWidth="1.8"
        width="17"
        x="3.5"
        y="3.5"
      />
      <circle
        cx="12"
        cy="12"
        r="3.75"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="17.4" cy="6.8" fill="currentColor" r="1.1" />
    </svg>
  );
}
