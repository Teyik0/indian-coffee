import { defineRoute } from "@teyik0/furin";
import type { ReactNode } from "react";
import { env } from "@/api/lib/env";
import { GalleryView } from "@/components/public/gallery-view";
import { publicImageSources } from "@/components/public/responsive-image";
import { Section, SectionHeader } from "@/components/public/section";
import { api } from "@/lib/client";
import { headLinks, socialMeta } from "@/lib/head";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({
    layout: rootRoute,
    mode: "isr",
    revalidate: 300,
    tags: ["content", "gallery"],
  })
  .loader(async () => {
    const { data: first, error } = await api().gallery.get({
      query: { page: 1, pageSize: 96 },
    });
    if (error) {
      throw new Response("La requête a échoué.", {
        status: error.status,
      });
    }
    if (!first.hasMore) {
      return { images: first.images };
    }
    const remaining = await Promise.all(
      Array.from(
        { length: Math.ceil(first.total / first.pageSize) - 1 },
        (_, index) =>
          api().gallery.get({
            query: { page: index + 2, pageSize: 96 },
          })
      )
    );
    return {
      images: [
        first.images,
        ...remaining.map((result) => {
          if (result.error) {
            throw new Response("La requête a échoué.", {
              status: result.error.status,
            });
          }
          return result.data.images;
        }),
      ].flat(),
    };
  })
  .head(() => ({
    links: headLinks({ href: `${env.APP_URL}/gallery`, rel: "canonical" }),
    meta: socialMeta({
      description:
        "Les plats, la salle et le tandoor du restaurant Indian Coffee à Savigny-le-Temple.",
      image: `${env.APP_URL}/public/gallery-1.webp`,
      title: "Galerie · Indian Coffee",
      url: `${env.APP_URL}/gallery`,
    }),
  }))
  .page(({ images }) => (
    <GalleryShell>
      <GalleryView images={images} />
    </GalleryShell>
  ));

function GalleryShell({ children }: { children: ReactNode }) {
  return (
    <>
      <section className="madras-page-hero grain">
        <div className="madras-page-hero-inner">
          <div className="madras-page-hero-copy">
            <p className="eyebrow mb-5 text-saffron">En images</p>
            <h1>
              La salle, le feu,
              <br />
              <em>les assiettes.</em>
            </h1>
            <p>
              Quelques instants de service et les plats qui font vivre Indian
              Coffee au quotidien.
            </p>
          </div>
          <div className="madras-page-hero-image">
            <img
              alt="Salle du restaurant Indian Coffee"
              decoding="async"
              fetchPriority="high"
              height={726}
              sizes="(max-width: 1024px) 100vw, 55vw"
              {...publicImageSources("/public/cover5.webp")}
              width={1000}
            />
          </div>
        </div>
      </section>
      <Section rhythm="normal">
        <SectionHeader
          description="Des assiettes généreuses, la salle et les moments de partage."
          eyebrow="La maison"
          title="Un regard sur Indian Coffee"
        />
        {children}
      </Section>
    </>
  );
}
