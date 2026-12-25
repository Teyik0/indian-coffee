import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconName } from "@/components/public/icons";
import { OpenStatus, WeekHours } from "@/components/public/opening-hours";
import { publicImageSources } from "@/components/public/responsive-image";
import { Section } from "@/components/public/section";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { site } from "@/content/site";
import { telHref } from "@/lib/format";
import type { Place } from "@/lib/rechop";
import { GoogleMap } from "./_google-map";

export function ContactShell({
  contact: { email, phone },
  place,
}: {
  contact: { email: string; phone: string };
  place: Place | null;
}) {
  return (
    <>
      <section className="madras-page-hero grain">
        <div className="madras-page-hero-inner">
          <div className="madras-page-hero-copy">
            <p className="eyebrow mb-5 text-saffron">Contact</p>
            <h1>
              Prenons le temps
              <br />
              <em>de vous recevoir.</em>
            </h1>
            <p>
              Une question, un groupe, une allergie ? Appelez-nous : c’est le
              plus rapide.
            </p>
            {place ? (
              <OpenStatus
                className="madras-open-status mt-6 self-start rounded-full border px-3 py-1 font-medium text-sm"
                place={place}
              />
            ) : null}
          </div>
          <div className="madras-page-hero-image">
            <img
              alt="Salle du restaurant Indian Coffee"
              decoding="async"
              fetchPriority="high"
              height={677}
              sizes="(max-width: 1024px) 100vw, 55vw"
              {...publicImageSources("/public/cover2.webp")}
              width={1000}
            />
          </div>
        </div>
      </section>

      <Section rhythm="normal">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
          <div className="flex flex-col gap-5">
            <Card>
              <CardHeader>
                <CardTitle>Nous joindre</CardTitle>
                <CardDescription>
                  Par téléphone pendant le service, par courriel le reste du
                  temps.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                <ContactLink
                  href={telHref(phone)}
                  icon="phone"
                  label="Téléphone"
                >
                  {phone}
                </ContactLink>
                <ContactLink
                  href={`mailto:${email}`}
                  icon="mail"
                  label="Courriel"
                >
                  {email}
                </ContactLink>
                {place?.address ? (
                  <ContactLink
                    href={site.mapUrl}
                    icon="mapPin"
                    label="Adresse"
                    rel="noreferrer"
                    target="_blank"
                  >
                    {place.address.line1}
                    <br />
                    {place.address.postalCode} {place.address.city}
                  </ContactLink>
                ) : null}
              </CardContent>
            </Card>

            {place ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Icon className="text-primary" name="clock" /> Horaires
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <WeekHours
                    place={place}
                    todayClassName="font-semibold text-primary"
                  />
                </CardContent>
              </Card>
            ) : null}
          </div>

          {place?.address ? (
            <GoogleMap
              address={`${place.address.line1}, ${place.address.postalCode} ${place.address.city}`}
              mapUrl={site.mapUrl}
            />
          ) : null}
        </div>
      </Section>
    </>
  );
}

function ContactLink({
  children,
  icon,
  label,
  ...link
}: ComponentProps<"a"> & {
  children: ReactNode;
  icon: IconName;
  label: string;
}) {
  return (
    <a className="flex items-start gap-3 hover:text-primary" {...link}>
      <Icon className="mt-0.5 shrink-0 text-primary" name={icon} />
      <span>
        <strong className="block">{label}</strong>
        {children}
      </span>
    </a>
  );
}
