import { defineRoute } from "@teyik0/furin";
import type { LucideIcon } from "lucide-react";
import { Clock3Icon, MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { OpenStatus, WeekHours } from "../../components/opening-hours";
import { PageHero } from "../../components/page-hero";
import { Section } from "../../components/section";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { site } from "../../content/site";
import { telHref } from "../../lib/format";
import { pageHead } from "../../lib/head";
import { GoogleMap } from "./components/google-map";

export const route = defineRoute("/contact/")
  .config({ mode: "isr", revalidate: 60 })
  .head(() =>
    pageHead({
      description:
        "Téléphone, adresse, horaires et itinéraire du restaurant Indian Coffee à Savigny-le-Temple.",
      image: "/public/cover.webp",
      path: "/contact",
      title: "Horaires et accès · Indian Coffee, Savigny-le-Temple",
    })
  )
  .page(({ contact: { email, phone }, place }) => (
    <>
      <PageHero
        accent="de vous recevoir."
        eyebrow="Contact"
        image={{
          alt: "Salle du restaurant Indian Coffee",
          height: 677,
          src: "/public/cover2.webp",
          width: 1000,
        }}
        title="Prenons le temps"
      >
        <p>
          Une question, un groupe, une allergie ? Appelez-nous : c’est le plus
          rapide.
        </p>
        {place ? (
          <OpenStatus
            className="madras-open-status mt-6 self-start rounded-full border px-3 py-1 text-sm font-medium"
            place={place}
          />
        ) : null}
      </PageHero>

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
                  Icon={PhoneIcon}
                  label="Téléphone"
                >
                  {phone}
                </ContactLink>
                <ContactLink
                  href={`mailto:${email}`}
                  Icon={MailIcon}
                  label="Courriel"
                >
                  {email}
                </ContactLink>
                {place?.address ? (
                  <ContactLink
                    href={site.mapUrl}
                    Icon={MapPinIcon}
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
                    <Clock3Icon className="text-primary" /> Horaires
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
  ));

function ContactLink({
  children,
  Icon,
  label,
  ...link
}: ComponentProps<"a"> & {
  children: ReactNode;
  Icon: LucideIcon;
  label: string;
}) {
  return (
    <a className="flex items-start gap-3 hover:text-primary" {...link}>
      <Icon className="mt-0.5 shrink-0 text-primary" />
      <span>
        <strong className="block">{label}</strong>
        {children}
      </span>
    </a>
  );
}
