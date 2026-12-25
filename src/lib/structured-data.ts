import { site } from "@/content/site";
import type { Range } from "./opening-hours";
import { WEEKDAYS } from "./opening-hours";
import type { Dish, MenuCategory, Place } from "./rechop";

const SCHEMA_DAYS = {
  fri: "Friday",
  mon: "Monday",
  sat: "Saturday",
  sun: "Sunday",
  thu: "Thursday",
  tue: "Tuesday",
  wed: "Wednesday",
} as const;

/** Escaped, so no text of the catalogue can close the script element. */
export const jsonLd = (data: object) => ({
  children: JSON.stringify({
    "@context": "https://schema.org",
    ...data,
  }).replaceAll("<", "\\u003c"),
  type: "application/ld+json",
});

const hoursOf = ({ closes, opens }: Range) => ({
  "@type": "OpeningHoursSpecification",
  closes: closes === "24:00" ? "23:59" : closes,
  opens,
});

/** How schema.org says closed all day. */
const CLOSED: Range = { closes: "00:00", opens: "00:00" };

export function restaurantJsonLd(
  contact: { email: string; phone: string },
  place: Place | null
) {
  return {
    "@id": `${site.url}/#restaurant`,
    "@type": "Restaurant",
    address: place?.address
      ? {
          "@type": "PostalAddress",
          addressCountry: place.address.country,
          addressLocality: place.address.city,
          postalCode: place.address.postalCode,
          streetAddress: [place.address.line1, place.address.line2]
            .filter(Boolean)
            .join(", "),
        }
      : undefined,
    currenciesAccepted: "EUR",
    description: site.tagline,
    email: contact.email,
    hasMap: site.mapUrl,
    hasMenu: `${site.url}/menu`,
    image: [`${site.url}/public/cover.webp`],
    logo: `${site.url}/public/indian-coffee-logo.webp`,
    name: site.name,
    openingHoursSpecification: place
      ? WEEKDAYS.flatMap((day) =>
          place.hours.week[day].map((range) => ({
            ...hoursOf(range),
            dayOfWeek: `https://schema.org/${SCHEMA_DAYS[day]}`,
          }))
        )
      : undefined,
    priceRange: "€€",
    sameAs: [site.instagramUrl, site.facebookUrl],
    servesCuisine: ["Indienne", "Sri-lankaise"],
    specialOpeningHoursSpecification: place?.exceptions.flatMap(
      ({ endsOn, ranges, startsOn }) =>
        (ranges.length > 0 ? ranges : [CLOSED]).map((range) => ({
          ...hoursOf(range),
          validFrom: startsOn,
          validThrough: endsOn,
        }))
    ),
    telephone: contact.phone,
    url: site.url,
  };
}

const offerOf = ({ priceMax, priceMin, soldOut }: Dish) =>
  priceMin === null
    ? undefined
    : {
        ...(priceMax === null || priceMax === priceMin
          ? { "@type": "Offer", price: (priceMin / 100).toFixed(2) }
          : {
              "@type": "AggregateOffer",
              highPrice: (priceMax / 100).toFixed(2),
              lowPrice: (priceMin / 100).toFixed(2),
            }),
        availability: `https://schema.org/${soldOut ? "OutOfStock" : "InStock"}`,
        priceCurrency: "EUR",
      };

export const menuJsonLd = (categories: MenuCategory[]) => ({
  "@id": `${site.url}/menu#menu`,
  "@type": "Menu",
  hasMenuSection: categories.map(({ dishes, name }) => ({
    "@type": "MenuSection",
    hasMenuItem: dishes.map((dish) => ({
      "@type": "MenuItem",
      description: dish.description || undefined,
      name: dish.name,
      offers: offerOf(dish),
    })),
    name,
  })),
  inLanguage: "fr-FR",
  name: `Carte ${site.name}`,
});

export const breadcrumbJsonLd = (trail: { name: string; path: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(({ name, path }, index) => ({
    "@type": "ListItem",
    item: new URL(path, site.url).href,
    name,
    position: index + 1,
  })),
});
