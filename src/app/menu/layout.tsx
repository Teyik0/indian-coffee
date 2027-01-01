import { defineRoute } from "@teyik0/furin";
import { PageHero } from "../../components/page-hero";

/** The banner stays in place from one category to the next. */
export const route = defineRoute("/menu")
  .config({ mode: "isr", revalidate: 60 })
  .layout(({ children }) => (
    <>
      <PageHero
        accent="au fil des saisons."
        eyebrow="Cuisine de maison"
        image={{
          alt: "Thali de spécialités indiennes",
          height: 667,
          src: "/public/cover4.webp",
          width: 400,
        }}
        title="La carte,"
      >
        <p>
          Tout est préparé sur place, et la carte est mise à jour au fil du
          service.
        </p>
      </PageHero>
      {children}
    </>
  ));
