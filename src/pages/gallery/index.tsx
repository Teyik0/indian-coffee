import { defineRoute } from "@teyik0/furin";
import {
  CompositeComponent,
  createCompositeComponent,
} from "@teyik0/furin/rsc";
import type { ReactNode } from "react";
import { env } from "@/api/lib/env";
import { api } from "@/lib/client";
import { headLinks, socialMeta } from "@/lib/head";
import { GalleryShell } from "./_gallery-shell";
import { GalleryView } from "./_gallery-view.client";

export const route = defineRoute("/gallery")
  .config({
    mode: "isr",
    revalidate: 300,
    tags: ["content", "gallery"],
  })
  .loader(async () => {
    const shell = await createCompositeComponent<{ children: ReactNode }>(
      ({ children }) => <GalleryShell>{children}</GalleryShell>
    );
    const { data: first, error } = await api.gallery.get.live({
      query: { page: 1, pageSize: 96 },
    });
    if (error) {
      throw error;
    }
    if (!first.hasMore) {
      return { images: first.images, shell };
    }
    const remaining = await Promise.all(
      Array.from(
        { length: Math.ceil(first.total / first.pageSize) - 1 },
        (_, index) =>
          api.gallery.get.live({
            query: { page: index + 2, pageSize: 96 },
          })
      )
    );
    return {
      images: [
        first.images,
        ...remaining.map((result) => {
          if (result.error) {
            throw result.error;
          }
          return result.data.images;
        }),
      ].flat(),
      shell,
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
  .page(({ images, shell }) => (
    <CompositeComponent src={shell}>
      <GalleryView images={images} />
    </CompositeComponent>
  ));
