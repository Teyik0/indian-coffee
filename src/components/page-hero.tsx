import type { ReactNode } from "react";
import { publicImageSources } from "./image";

/** The banner of a page: `children` is its introduction. */
export function PageHero({
  accent,
  children,
  eyebrow,
  image,
  title,
}: {
  accent: string;
  children: ReactNode;
  eyebrow: string;
  image: { alt: string; height: number; src: string; width: number };
  title: string;
}) {
  return (
    <section className="madras-page-hero grain">
      <div className="madras-page-hero-inner">
        <div className="madras-page-hero-copy">
          <p className="mb-5 eyebrow text-saffron">{eyebrow}</p>
          <h1>
            {title}
            <br />
            <em>{accent}</em>
          </h1>
          {children}
        </div>
        <div className="madras-page-hero-image">
          <img
            alt={image.alt}
            decoding="async"
            fetchPriority="high"
            height={image.height}
            sizes="(max-width: 1024px) 100vw, 55vw"
            {...publicImageSources(image.src)}
            width={image.width}
          />
        </div>
      </div>
    </section>
  );
}
