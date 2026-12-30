import { defineRoute } from "@teyik0/furin";
import { GalleryDesk } from "./components/gallery-desk";

export const route = defineRoute("/admin/(bureau)/galerie/")
  .config({ mode: "ssr" })
  .head(() => ({ meta: [{ title: "Galerie · Back-office Indian Coffee" }] }))
  .page(({ office }) =>
    office ? <GalleryDesk latest={office.gallery} /> : null
  );
