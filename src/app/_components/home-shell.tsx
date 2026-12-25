import { Link } from "@teyik0/furin/link";
import { DishPhoto } from "@/components/public/dish-photo";
import { Icon } from "@/components/public/icons";
import { OpenStatus, WeekHours } from "@/components/public/opening-hours";
import {
  MediaImage,
  publicImageSources,
} from "@/components/public/responsive-image";
import { Section, SectionHeader } from "@/components/public/section";
import { buttonVariants } from "@/components/ui/button";
import { gallery } from "@/content/gallery";
import { site } from "@/content/site";
import { formatPrice, telHref } from "@/lib/format";
import type { Dish, Place } from "@/lib/rechop";
import { cn } from "@/lib/utils";

const PREVIEWED_PHOTOS = 5;

export function HomeShell({
  phone,
  place,
  signatures,
}: {
  phone: string;
  place: Place | null;
  signatures: Dish[];
}) {
  return (
    <>
      <HomeHero place={place} />

      <Section className="border-b" rhythm="tight">
        <ul className="grid gap-6 sm:grid-cols-3">
          <li className="flex items-center gap-3">
            <Icon className="shrink-0 text-primary" name="utensils" />
            <span>
              <strong className="block">Préparé maison</strong>
              <span className="text-muted-foreground text-sm">
                Épices torréfiées, sauces mijotées
              </span>
            </span>
          </li>
          <li className="flex items-center gap-3">
            <Icon className="shrink-0 text-primary" name="sparkles" />
            <span>
              <strong className="block">Une maison familiale</strong>
              <span className="text-muted-foreground text-sm">
                À Savigny-le-Temple depuis 2012
              </span>
            </span>
          </li>
          <li className="flex items-center gap-3">
            <Icon className="shrink-0 text-primary" name="mapPin" />
            <span>
              <strong className="block">Facile d’accès</strong>
              <span className="text-muted-foreground text-sm">
                À quelques minutes de Carré Sénart
              </span>
            </span>
          </li>
        </ul>
      </Section>

      <Section rhythm="loose">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div className="madras-story-photo reveal relative">
            <img
              alt="Assortiment de spécialités Indian Coffee"
              className="madras-story-collage w-full object-contain"
              height={800}
              loading="lazy"
              sizes="(max-width: 1024px) 100vw, 45vw"
              {...publicImageSources("/public/story.webp")}
              width={1000}
            />
            <div className="madras-story-year hidden bg-primary px-6 py-5 text-primary-foreground shadow-panel lg:block">
              <p className="font-display text-4xl leading-none">2012</p>
              <p className="mt-1 text-primary-foreground/70 text-xs">
                Ouverture de la maison
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <p className="eyebrow text-primary">Notre histoire</p>
            <h2 className="font-display text-title">{site.story.title}</h2>
            <div className="editorial-rule" />
            <p className="text-lead text-muted-foreground">{site.story.body}</p>
            <Link
              className={cn(
                buttonVariants({ variant: "outline" }),
                "self-start"
              )}
              to="/galerie"
            >
              Voir la galerie <Icon data-icon="inline-end" name="arrowRight" />
            </Link>
          </div>
        </div>
      </Section>

      {signatures.length > 0 ? (
        <Section rhythm="loose" tone="warm">
          <SectionHeader
            aside={
              <Link
                className={buttonVariants({ variant: "outline" })}
                to="/menu"
              >
                Voir toute la carte
              </Link>
            }
            eyebrow="À goûter"
            title="Les signatures de la maison"
          />
          <div className="reveal-stagger grid gap-6 md:grid-cols-3">
            {signatures.map((dish) => (
              <article
                className="madras-dish-card group flex flex-col overflow-hidden bg-card shadow-card transition duration-500 hover:shadow-lift"
                key={dish.id}
              >
                {dish.imgMedium ? (
                  <div className="aspect-4/3 overflow-hidden">
                    <DishPhoto
                      alt={dish.name}
                      className="size-full transition duration-700 group-hover:scale-105"
                      src={dish.imgMedium}
                    />
                  </div>
                ) : null}
                <div className="flex flex-1 flex-col gap-3 p-6">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-display text-2xl leading-tight">
                      {dish.name}
                    </h3>
                    <span className="numeric shrink-0 font-display text-lg text-primary">
                      {formatPrice(dish)}
                    </span>
                  </div>
                  {dish.description ? (
                    <p className="text-muted-foreground">{dish.description}</p>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </Section>
      ) : null}

      <Section rhythm="loose">
        <SectionHeader
          description="Des assiettes colorées, un tandoor brûlant et une salle pensée pour prendre le temps."
          eyebrow="En images"
          title="Un aperçu de notre table"
        />
        <div className="madras-gallery-grid grid grid-cols-2 gap-3 md:grid-cols-4 md:grid-rows-2">
          {gallery.slice(0, PREVIEWED_PHOTOS).map((image, index) => (
            <MediaImage
              className={`size-full rounded-xl ${
                index === 0 ? "md:col-span-2 md:row-span-2" : "aspect-square"
              }`}
              key={image.src}
              media={image}
              sizes="(max-width: 768px) 50vw, 25vw"
            />
          ))}
        </div>
      </Section>

      <Section rhythm="normal">
        <div className="grain grid gap-10 overflow-hidden bg-tamarind p-8 text-paper shadow-panel md:grid-cols-2 md:p-12">
          <div className="flex flex-col gap-5">
            <p className="eyebrow text-saffron">Venir chez nous</p>
            <h2 className="font-display text-title">
              À quelques minutes de Carré Sénart
            </h2>
            {place?.address ? (
              <address className="text-lead text-paper/78 not-italic">
                {place.address.line1}
                <br />
                {place.address.postalCode} {place.address.city}
              </address>
            ) : null}
            <div className="mt-2 flex flex-wrap gap-3">
              <a
                aria-label="Ouvrir l’itinéraire vers Indian Coffee"
                className={buttonVariants({ variant: "secondary" })}
                href={site.mapUrl}
                rel="noreferrer"
                target="_blank"
              >
                <Icon data-icon="inline-start" name="mapPin" />
                Ouvrir l’itinéraire
              </a>
              <a
                aria-label={`Appeler Indian Coffee au ${phone}`}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "border-paper/30 bg-transparent text-paper hover:bg-paper/10 hover:text-paper"
                )}
                href={telHref(phone)}
              >
                <Icon data-icon="inline-start" name="phone" />
                {phone}
              </a>
            </div>
          </div>

          {place ? (
            <div className="md:border-paper/15 md:border-l md:pl-10">
              <h3 className="eyebrow mb-4 text-saffron">Horaires</h3>
              <WeekHours
                className="text-paper/78"
                place={place}
                todayClassName="font-semibold text-saffron"
              />
            </div>
          ) : null}
        </div>
      </Section>
    </>
  );
}

function HomeHero({ place }: { place: Place | null }) {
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
