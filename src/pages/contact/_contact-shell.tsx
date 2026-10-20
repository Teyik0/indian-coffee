import type { ReactNode } from "react";
import type { SiteContent } from "@/api/modules/content/model";
import { Icon } from "@/components/public/icons";
import { publicImageSources } from "@/components/public/responsive-image";
import { Section } from "@/components/public/section";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { GoogleMap } from "./_google-map";
import { OpenStatus } from "./_open-status";

export function ContactShell({
  children,
  content,
  maxPartySize,
}: {
  children: ReactNode;
  content: SiteContent;
  maxPartySize: number;
}) {
  return (
    <>
      <section className="madras-page-hero grain">
        <div className="madras-page-hero-inner">
          <div className="madras-page-hero-copy">
            <p className="eyebrow mb-5 text-saffron">Votre table</p>
            <h1>
              Prenons le temps
              <br />
              <em>de vous recevoir.</em>
            </h1>
            <p>
              {content.reservationNotice} Pour un groupe de plus de{" "}
              {maxPartySize} personnes, appelez-nous directement.
            </p>
            <OpenStatus
              className="madras-open-status mt-6 self-start"
              state={content.openState}
            />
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
        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-start">
          <Card className="madras-reservation-card shadow-card">
            <CardHeader>
              <CardTitle className="font-display text-3xl">
                Demande de réservation
              </CardTitle>
              <CardDescription>
                La table n’est retenue qu’après réception de notre confirmation
                par courriel.
              </CardDescription>
            </CardHeader>
            <CardContent>{children}</CardContent>
          </Card>

          <div className="flex flex-col gap-5">
            <Card>
              <CardHeader>
                <CardTitle>Nous contacter</CardTitle>
                <CardDescription>
                  Le téléphone reste le plus rapide pour une demande de dernière
                  minute.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                <a
                  className="flex items-start gap-3 hover:text-primary"
                  href={`tel:${content.phone.replace(/[^\d+]/g, "")}`}
                >
                  <Icon className="mt-0.5 shrink-0 text-primary" name="phone" />
                  <span>
                    <strong className="block">Téléphone</strong>
                    {content.phone}
                  </span>
                </a>
                <a
                  className="flex items-start gap-3 hover:text-primary"
                  href={`mailto:${content.email}`}
                >
                  <Icon className="mt-0.5 shrink-0 text-primary" name="mail" />
                  <span>
                    <strong className="block">Email</strong>
                    {content.email}
                  </span>
                </a>
                <a
                  className="flex items-start gap-3 hover:text-primary"
                  href={content.mapUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  <Icon
                    className="mt-0.5 shrink-0 text-primary"
                    name="mapPin"
                  />
                  <span>
                    <strong className="block">Adresse</strong>
                    {content.addressLine}
                    <br />
                    {content.postalCode} {content.city}
                  </span>
                </a>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Icon className="text-primary" name="clock" /> Horaires
                </CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="flex flex-col gap-2">
                  {content.hours.map((slot) => {
                    const isToday = slot.isoDays.includes(content.todayIsoDay);
                    return (
                      <div
                        className={
                          isToday
                            ? "flex items-baseline justify-between gap-5 rounded-md bg-secondary/60 px-2 py-1 font-semibold"
                            : "flex items-baseline justify-between gap-5 px-2 py-1"
                        }
                        key={slot.day}
                      >
                        <dt>{slot.day}</dt>
                        <dd className="numeric">{slot.value}</dd>
                      </div>
                    );
                  })}
                </dl>
              </CardContent>
            </Card>

            <GoogleMap
              address={`${content.addressLine}, ${content.postalCode} ${content.city}`}
              mapUrl={content.mapUrl}
            />
          </div>
        </div>
      </Section>
    </>
  );
}
