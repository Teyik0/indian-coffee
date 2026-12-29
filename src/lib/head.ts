import { site } from "../content/site";

/** Furin takes links as records of strings, without optional keys. */
const link = (attributes: {
  href: string;
  rel: string;
  [key: string]: string;
}) => attributes;

export function pageHead({
  description,
  image,
  path,
  private: hidden = false,
  title,
  type = "website",
}: {
  description: string;
  image: string;
  path: string;
  /** A page of the order, which search engines leave out. */
  private?: boolean;
  title: string;
  type?: string;
}) {
  const url = new URL(path, site.url).href;
  const imageUrl = new URL(image, site.url).href;
  return {
    links: [
      link({ href: "/public/favicon.webp", rel: "icon", type: "image/webp" }),
      link({ href: url, rel: "canonical" }),
    ],
    meta: [
      { title },
      { content: description, name: "description" },
      { content: type, property: "og:type" },
      { content: title, property: "og:title" },
      { content: description, property: "og:description" },
      { content: imageUrl, property: "og:image" },
      { content: url, property: "og:url" },
      { content: "fr_FR", property: "og:locale" },
      { content: site.name, property: "og:site_name" },
      { content: "summary_large_image", name: "twitter:card" },
      { content: title, name: "twitter:title" },
      { content: description, name: "twitter:description" },
      { content: imageUrl, name: "twitter:image" },
      ...(hidden ? [{ content: "noindex", name: "robots" }] : []),
    ],
  };
}
