import { defineRoute } from "@teyik0/furin";
import * as Effect from "effect4/Effect";
import { t } from "elysia";
import { ArrowLeftIcon } from "lucide-react";
import { requireBackOfficeSession } from "@/api/lib/protected-admin-page";
import { AdminLink } from "@/components/admin/admin-link";
import { AdminPage } from "@/components/admin/page-shell";
import { ReservationDetail } from "@/components/admin/reservation-detail";
import { adminRoutes } from "@/components/admin/routes";
import { Button } from "@/components/ui/button";
import { apiEffect, getApi, runLoaderEffect } from "@/lib/api-client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({
    layout: rootRoute,
    mode: "ssr",
    params: t.Object({ id: t.String() }),
  })
  .loader(({ request, redirect, params }) =>
    runLoaderEffect(
      Effect.gen(function* () {
        yield* requireBackOfficeSession(
          request,
          redirect,
          "reservations:write"
        );
        const { reservation, events } = yield* apiEffect((signal) =>
          getApi()
            .api.admin.reservations({ id: params.id })
            .get({ fetch: { signal }, headers: request.headers })
        );
        return { events, reservation };
      }),
      request.signal
    )
  )
  .head(({ reservation }) => ({
    meta: [
      { title: `${reservation.reference} · Administration Indian Coffee` },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ reservation, events }) => (
    <AdminPage
      breadcrumbs={
        <Button
          className="-ml-2 self-start"
          nativeButton={false}
          render={<AdminLink to={adminRoutes.reservations} />}
          size="sm"
          variant="ghost"
        >
          <ArrowLeftIcon data-icon="inline-start" />
          Retour aux réservations
        </Button>
      }
      description={`Demande ${reservation.reference}`}
      title={reservation.fullName}
    >
      <ReservationDetail events={events} reservation={reservation} />
    </AdminPage>
  ));
