import { defineRoute } from "@teyik0/furin";
import {
  CompositeComponent,
  createCompositeComponent,
} from "@teyik0/furin/rsc";
import type { ReactNode } from "react";
import { gallery } from "@/content/gallery";
import { pageHead } from "@/lib/head";
import { GalleryShell } from "./_components/gallery-shell";
import { GalleryView } from "./_components/gallery-view.client";

export const route = defineRoute("/galerie/")
  .config({ mode: "isr", revalidate: 60 })
  .loader(async () => ({
    shell: await createCompositeComponent<{ children: ReactNode }>(
      ({ children }) => <GalleryShell>{children}</GalleryShell>
    ),
  }))
  .head(() =>
    pageHead({
      description:
        "Les plats, la salle et le tandoor du restaurant Indian Coffee à Savigny-le-Temple.",
      image: "/public/gallery-1.webp",
      path: "/galerie",
      title: "Galerie · Indian Coffee",
    })
  )
  .page(({ shell }) => (
    <CompositeComponent src={shell}>
      <GalleryView images={gallery} />
    </CompositeComponent>
  ));
