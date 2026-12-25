import { MapPinIcon, PhoneIcon } from "lucide-react";
import { WeekHours } from "../../components/opening-hours";
import { Section } from "../../components/section";
import { buttonVariants } from "../../components/ui/button";
import { site } from "../../content/site";
import type { Place } from "../../lib/api";
import { telHref } from "../../lib/format";
import { cn } from "../../lib/utils";

export function Visit({
  phone,
  place,
}: {
  phone: string;
  place: Place | null;
}) {
  return (
    <Section rhythm="normal">
      <div className="grain grid gap-10 overflow-hidden bg-tamarind p-8 text-paper shadow-panel md:grid-cols-2 md:p-12">
        <div className="flex flex-col gap-5">
          <p className="eyebrow text-saffron">Venir chez nous</p>
          <h2 className="font-display text-title">
            À quelques minutes de Carré Sénart
          </h2>
          {place?.address ? (
            <address className="text-lead text-paper/78 not-italic">
              {place.address.line1}
              <br />
              {place.address.postalCode} {place.address.city}
            </address>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-3">
            <a
              aria-label="Ouvrir l’itinéraire vers Indian Coffee"
              className={buttonVariants({ variant: "secondary" })}
              href={site.mapUrl}
              rel="noreferrer"
              target="_blank"
            >
              <MapPinIcon data-icon="inline-start" />
              Ouvrir l’itinéraire
            </a>
            <a
              aria-label={`Appeler Indian Coffee au ${phone}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "border-paper/30 bg-transparent text-paper hover:bg-paper/10 hover:text-paper"
              )}
              href={telHref(phone)}
            >
              <PhoneIcon data-icon="inline-start" />
              {phone}
            </a>
          </div>
        </div>

        {place ? (
          <div className="md:border-l md:border-paper/15 md:pl-10">
            <h3 className="mb-4 eyebrow text-saffron">Horaires</h3>
            <WeekHours
              className="text-paper/78"
              place={place}
              todayClassName="font-semibold text-saffron"
            />
          </div>
        ) : null}
      </div>
    </Section>
  );
}
