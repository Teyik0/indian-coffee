import { defineRoute } from "@teyik0/furin";
import { PageHero } from "../../components/page-hero";
import { Section, SectionHeader } from "../../components/section";
import { gallery } from "../../content/gallery";
import { pageHead } from "../../lib/head";
import { Gallery } from "./components/gallery";

export const route = defineRoute("/galerie/")
  .config({ mode: "isr", revalidate: 60 })
  .head(() =>
    pageHead({
      description:
        "Les plats, la salle et le tandoor du restaurant Indian Coffee à Savigny-le-Temple.",
      image: "/public/gallery-1.webp",
      path: "/galerie",
      title: "Galerie · Indian Coffee",
    })
  )
  .page(() => (
    <>
      <PageHero
        accent="les assiettes."
        eyebrow="En images"
        image={{
          alt: "Salle du restaurant Indian Coffee",
          height: 726,
          src: "/public/cover5.webp",
          width: 1000,
        }}
        title="La salle, le feu,"
      >
        <p>
          Quelques instants de service et les plats qui font vivre Indian Coffee
          au quotidien.
        </p>
      </PageHero>
      <Section rhythm="normal">
        <SectionHeader
          description="Des assiettes généreuses, la salle et les moments de partage."
          eyebrow="La maison"
          title="Un regard sur Indian Coffee"
        />
        <Gallery images={gallery} />
      </Section>
    </>
  ));
