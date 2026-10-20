import { publicImageSources } from "@/components/public/responsive-image";

export function MenuHero() {
  return (
    <section className="madras-page-hero grain">
      <div className="madras-page-hero-inner">
        <div className="madras-page-hero-copy">
          <p className="eyebrow mb-5 text-saffron">Cuisine de maison</p>
          <h1>
            La carte,
            <br />
            <em>au fil des saisons.</em>
          </h1>
          <p>
            Tout est préparé sur place. Les plats marqués indisponibles
            reviendront : la carte est mise à jour au fil du service.
          </p>
        </div>
        <div className="madras-page-hero-image">
          <img
            alt="Thali de spécialités indiennes"
            decoding="async"
            fetchPriority="high"
            height={667}
            sizes="(max-width: 1024px) 100vw, 55vw"
            {...publicImageSources("/public/cover4.webp")}
            width={400}
          />
        </div>
      </div>
    </section>
  );
}
