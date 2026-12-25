import { defineRoute } from "@teyik0/furin";
import { renderServerComponent } from "@teyik0/furin/rsc";
import { pageHead } from "@/lib/head";
import { ContactShell } from "./_components/contact-shell";

export const route = defineRoute("/contact/")
  .config({ mode: "isr", revalidate: 60 })
  .loader(async ({ contact, place }) => ({
    page: await renderServerComponent(
      <ContactShell contact={await contact} place={await place} />
    ),
  }))
  .head(() =>
    pageHead({
      description:
        "Téléphone, adresse, horaires et itinéraire du restaurant Indian Coffee à Savigny-le-Temple.",
      image: "/public/cover.webp",
      path: "/contact",
      title: "Contact et horaires · Indian Coffee",
    })
  )
  .page(({ page }) => page);
