import { Link } from "@teyik0/furin/link";
import type { ReactNode } from "react";

/** What to eat here and where it is, for the visitors and the search engines. */
export const Craving = () => (
  <section className="mx-auto max-w-[90rem] px-5 pt-4 sm:pt-8 lg:px-8">
    <h2 className="font-display text-heading">
      Manger indien à Savigny-le-Temple, sur place ou à emporter
    </h2>
    <p className="madras-craving">
      Envie d’un <Bite name="naan" />
      cheese naan qui sort du tandoor, d’un <Bite name="butter-chicken" />
      butter chicken ou d’un <Bite name="naandwich" />
      naandwich avec des frites ? Notre restaurant et fast food indien est à
      quelques minutes de Carré Sénart.
    </p>
    <div className="mt-14 grid gap-x-12 gap-y-10 sm:mt-20 md:grid-cols-3">
      <Answer title="Que goûter en premier ?">
        Samossas ou badjis pour commencer, puis un{" "}
        <DishLink slug="plats">curry, un biryani ou un kottu</DishLink>, le plat
        de rue du Sri Lanka. Côté{" "}
        <DishLink slug="specialites">spécialités</DishLink>, le butter chicken
        et le chicken 65.
      </Answer>
      <Answer title="Et sans viande ?">
        Dal, palak paneer, thali, dosai croustillants : les{" "}
        <DishLink slug="plats-vegetariens">plats végétariens</DishLink> ont
        toute leur place sur la carte, avec leurs propres recettes.
      </Answer>
      <Answer title="Où nous trouver ?">
        À Savigny-le-Temple, en Seine-et-Marne (77), tout près de Cesson,
        Lieusaint et Nandy.{" "}
        <Link className="madras-inline-link" to="/contact">
          Voir le plan et l’accès
        </Link>
        .
      </Answer>
    </div>
  </section>
);

/** A round photo of a dish, set in the sentence like a word. */
const Bite = ({ name }: { name: string }) => (
  <img
    alt=""
    className="madras-bite"
    height={320}
    loading="lazy"
    src={`/public/plats/${name}.webp`}
    width={320}
  />
);

const Answer = ({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) => (
  <div>
    <h3 className="font-display text-2xl">{title}</h3>
    <p className="mt-3 text-lg text-muted-foreground">{children}</p>
  </div>
);

const DishLink = ({
  children,
  slug,
}: {
  children: ReactNode;
  slug: string;
}) => (
  <Link className="madras-inline-link" params={{ slug }} to="/menu/:slug">
    {children}
  </Link>
);
