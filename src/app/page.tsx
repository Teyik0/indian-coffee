import { defineRoute } from "@teyik0/furin";
import { Link } from "@teyik0/furin/link";
import {
  ArrowRightIcon,
  MapPinIcon,
  SparklesIcon,
  UtensilsIcon,
} from "lucide-react";
import { GalleryPhoto } from "../components/gallery-photo";
import { publicImageSources } from "../components/image";
import { Section, SectionHeader } from "../components/section";
import { buttonVariants } from "../components/ui/button";
import { site } from "../content/site";
import type { GalleryPhoto as Photo } from "../lib/api";
import { getGallery, getSignatures } from "../lib/api";
import { pageHead } from "../lib/head";
import { jsonLd, restaurantJsonLd } from "../lib/structured-data";
import { cn } from "../lib/utils";
import { Hero } from "./components/hero";
import { Signatures } from "./components/signatures";
import { Visit } from "./components/visit";

export const route = defineRoute("/")
  .config({ mode: "isr", revalidate: 60 })
  .loader(async () => {
    const [photos, signatures] = await Promise.all([
      getGallery(),
      getSignatures(),
    ]);
    return { photos: photos.slice(0, PREVIEWED_PHOTOS), signatures };
  })
  .head(({ contact, place }) => ({
    ...pageHead({
      description:
        "Cuisine indienne et sri-lankaise faite maison à Savigny-le-Temple. Carte, prix, horaires et accès.",
      image: "/public/cover.webp",
      path: "/",
      title: "Indian Coffee · Restaurant indien à Savigny-le-Temple",
      type: "restaurant",
    }),
    scripts: [jsonLd(restaurantJsonLd(contact, place))],
  }))
  .page(({ contact, photos, place, signatures }) => (
    <>
      <Hero place={place} />
      <Facts />
      <Story />
      <Signatures dishes={signatures} />
      <Preview photos={photos} />
      <Visit phone={contact.phone} place={place} />
    </>
  ));

const PREVIEWED_PHOTOS = 5;

const FACTS = [
  {
    detail: "Épices torréfiées, sauces mijotées",
    Icon: UtensilsIcon,
    title: "Préparé maison",
  },
  {
    detail: "À Savigny-le-Temple depuis 2012",
    Icon: SparklesIcon,
    title: "Une maison familiale",
  },
  {
    detail: "À quelques minutes de Carré Sénart",
    Icon: MapPinIcon,
    title: "Facile d’accès",
  },
];

function Facts() {
  return (
    <Section className="border-b" rhythm="tight">
      <ul className="grid gap-6 sm:grid-cols-3">
        {FACTS.map(({ detail, Icon, title }) => (
          <li className="flex items-center gap-3" key={title}>
            <Icon className="shrink-0 text-primary" />
            <span>
              <strong className="block">{title}</strong>
              <span className="text-sm text-muted-foreground">{detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Story() {
  return (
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
            <p className="mt-1 text-xs text-primary-foreground/70">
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
            className={cn(buttonVariants({ variant: "outline" }), "self-start")}
            to="/galerie"
          >
            Voir la galerie <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </div>
      </div>
    </Section>
  );
}

function Preview({ photos }: { photos: Photo[] }) {
  if (photos.length === 0) {
    return null;
  }
  return (
    <Section rhythm="loose">
      <SectionHeader
        description="Des assiettes colorées, un tandoor brûlant et une salle pensée pour prendre le temps."
        eyebrow="En images"
        title="Un aperçu de notre table"
      />
      <div className="madras-gallery-grid grid grid-cols-2 gap-3 md:grid-cols-4 md:grid-rows-2">
        {photos.map((photo, index) => (
          <GalleryPhoto
            className={`size-full rounded-xl ${
              index === 0 ? "md:col-span-2 md:row-span-2" : "aspect-square"
            }`}
            key={photo.id}
            photo={photo}
            sizes={index === 0 ? "50vw" : "(max-width: 768px) 50vw, 25vw"}
          />
        ))}
      </div>
    </Section>
  );
}
