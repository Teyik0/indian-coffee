import { Link } from "@teyik0/furin/link";
import { publicImageSources } from "../../components/image";
import { OpenStatus } from "../../components/opening-hours";
import { site } from "../../content/site";
import type { Place } from "../../lib/api";

export function Hero({ place }: { place: Place | null }) {
  return (
    <section className="madras-hero grain relative overflow-hidden bg-tamarind text-paper">
      <div className="mx-auto grid min-h-[calc(100svh-5rem)] max-w-[90rem] items-center lg:grid-cols-[0.82fr_1.18fr]">
        <div className="relative z-10 flex flex-col justify-center px-5 py-20 lg:px-8 lg:py-10">
          <p className="madras-hero-location">
            {site.hero.eyebrow}
            <span aria-hidden />
            Maison depuis 2012
          </p>
          <h1 className="madras-hero-title">
            {site.hero.lead},
            <br />
            <em>{site.hero.accent}</em>
          </h1>
          <p className="mt-7 max-w-xl text-lead text-paper/72">
            {site.hero.intro}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Link className="madras-hero-primary-action" to="/menu">
              Découvrir la carte <span aria-hidden>→</span>
            </Link>
            <Link className="madras-hero-secondary-action" to="/contact">
              Nous trouver
            </Link>
          </div>
        </div>
        <div className="madras-hero-image reveal reveal-late relative min-h-96 lg:min-h-[calc(100svh-8rem)]">
          <img
            alt="Table de spécialités indiennes servie chez Indian Coffee"
            className="absolute inset-0 size-full object-cover"
            decoding="async"
            fetchPriority="high"
            height={432}
            sizes="(max-width: 1024px) 100vw, 55vw"
            {...publicImageSources("/public/cover1.webp")}
            width={1000}
          />
          <div className="madras-hero-image-shade" />
          {place ? (
            <div className="madras-hero-service">
              <span>En ce moment</span>
              <strong>
                <OpenStatus place={place} />
              </strong>
            </div>
          ) : null}
        </div>
      </div>
      <p aria-hidden className="madras-hero-mark">
        IC
      </p>
    </section>
  );
}
