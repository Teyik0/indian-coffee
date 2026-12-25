import type { ReactNode } from "react";
import { publicImageSources } from "@/components/public/responsive-image";
import { Section, SectionHeader } from "@/components/public/section";

export function GalleryShell({ children }: { children: ReactNode }) {
  return (
    <>
      <section className="madras-page-hero grain">
        <div className="madras-page-hero-inner">
          <div className="madras-page-hero-copy">
            <p className="eyebrow mb-5 text-saffron">En images</p>
            <h1>
              La salle, le feu,
              <br />
              <em>les assiettes.</em>
            </h1>
            <p>
              Quelques instants de service et les plats qui font vivre Indian
              Coffee au quotidien.
            </p>
          </div>
          <div className="madras-page-hero-image">
            <img
              alt="Salle du restaurant Indian Coffee"
              decoding="async"
              fetchPriority="high"
              height={726}
              sizes="(max-width: 1024px) 100vw, 55vw"
              {...publicImageSources("/public/cover5.webp")}
              width={1000}
            />
          </div>
        </div>
      </section>
      <Section rhythm="normal">
        <SectionHeader
          description="Des assiettes généreuses, la salle et les moments de partage."
          eyebrow="La maison"
          title="Un regard sur Indian Coffee"
        />
        {children}
      </Section>
    </>
  );
}
