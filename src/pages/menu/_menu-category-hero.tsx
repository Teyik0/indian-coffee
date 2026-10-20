export function MenuCategoryHero({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="madras-page-hero madras-page-hero-compact grain">
      <div className="madras-page-hero-inner">
        <div className="madras-page-hero-copy">
          <nav aria-label="Fil d’Ariane" className="mb-6">
            <ol className="flex flex-wrap items-center gap-2 text-paper/70 text-sm">
              <li>
                <a className="hover:text-saffron" href="/">
                  Accueil
                </a>
              </li>
              <li aria-hidden>/</li>
              <li>
                <a className="hover:text-saffron" href="/menu">
                  La carte
                </a>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page">{title}</li>
            </ol>
          </nav>
          <h1>{title}</h1>
          {description ? <p>{description}</p> : null}
        </div>
      </div>
    </section>
  );
}
