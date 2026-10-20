import { defineRoute } from "@teyik0/furin";
import {
  CompositeComponent,
  createCompositeComponent,
} from "@teyik0/furin/rsc";
import type { ReactNode } from "react";
import { env } from "@/api/lib/env";
import { Toaster } from "@/components/ui/sonner";
import { api } from "@/lib/client";
import { headLinks, socialMeta } from "@/lib/head";
import { ContactShell } from "./_contact-shell";
import { ReservationForm } from "./_reservation-form.client";

export const route = defineRoute("/contact")
  .config({
    mode: "isr",
    revalidate: 300,
    tags: ["content", "reservations"],
  })
  .loader(async ({ content }) => {
    const [{ data: calendar, error }, siteContent] = await Promise.all([
      api.reservations.calendar.get.live({ query: { days: 60 } }),
      content,
    ]);
    if (error) {
      throw error;
    }
    return {
      calendar,
      contact: await createCompositeComponent<{ children: ReactNode }>(
        ({ children }) => (
          <ContactShell
            content={siteContent}
            maxPartySize={calendar.maxPartySize}
          >
            {children}
          </ContactShell>
        )
      ),
    };
  })
  .head(() => ({
    links: headLinks({ href: `${env.APP_URL}/contact`, rel: "canonical" }),
    meta: socialMeta({
      description:
        "Demandez une table chez Indian Coffee à Savigny-le-Temple : créneaux disponibles, horaires et itinéraire.",
      image: `${env.APP_URL}/public/cover.webp`,
      title: "Réserver une table · Indian Coffee",
      url: `${env.APP_URL}/contact`,
    }),
  }))
  .page(({ calendar, contact }) => (
    <>
      <Toaster position="top-right" />
      <CompositeComponent src={contact}>
        <ReservationForm calendar={calendar} />
      </CompositeComponent>
    </>
  ));
