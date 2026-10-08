export interface HeadLink {
  href: string;
  rel: string;
  [key: string]: string;
}

export function headLinks(...entries: HeadLink[]): HeadLink[] {
  return entries;
}

export function socialMeta({
  title,
  description,
  url,
  image,
  type = "website",
}: {
  title: string;
  description: string;
  url: string;
  image: string;
  type?: string;
}) {
  return [
    { title },
    { content: description, name: "description" },
    { content: type, property: "og:type" },
    { content: title, property: "og:title" },
    { content: description, property: "og:description" },
    { content: image, property: "og:image" },
    { content: url, property: "og:url" },
    { content: "fr_FR", property: "og:locale" },
    { content: "Indian Coffee", property: "og:site_name" },
    { content: "summary_large_image", name: "twitter:card" },
    { content: title, name: "twitter:title" },
    { content: description, name: "twitter:description" },
    { content: image, name: "twitter:image" },
  ];
}
