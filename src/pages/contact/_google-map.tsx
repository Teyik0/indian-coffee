export function GoogleMap({
  address,
  mapUrl,
}: {
  address: string;
  mapUrl: string;
}) {
  const embedUrl = `https://www.google.com/maps?q=${encodeURIComponent(`Indian Coffee, ${address}`)}&output=embed`;

  return (
    <div className="overflow-hidden bg-tamarind text-paper">
      <iframe
        allowFullScreen
        className="h-96 w-full border border-border"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        sandbox="allow-popups allow-same-origin allow-scripts"
        src={embedUrl}
        title="Carte Google Maps du restaurant Indian Coffee"
      />
      <a
        className="block px-7 py-4 font-medium hover:underline"
        href={mapUrl}
        rel="noreferrer"
        target="_blank"
      >
        Obtenir l’itinéraire ↗
      </a>
    </div>
  );
}
