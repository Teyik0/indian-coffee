import { defineRoute } from "@teyik0/furin";
import { ArrowLeftIcon } from "lucide-react";
import * as v from "valibot";
import { runProtectedAdminLoader } from "@/api/lib/protected-admin-page";
import { AdminLink } from "@/components/admin/admin-link";
import { AdminPage } from "@/components/admin/page-shell";
import { ReservationDetail } from "@/components/admin/reservation-detail";
import { adminRoutes } from "@/components/admin/routes";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client";
import { routeParams } from "@/lib/route-params";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({
    layout: rootRoute,
    mode: "ssr",
    params: routeParams(v.object({ id: v.string() })),
  })
  .loader(({ request, redirect, params }) =>
    runProtectedAdminLoader(redirect, async () => {
      const { data, error } = await api()
        .admin.reservations({ id: params.id })
        .get({ fetch: { signal: request.signal }, headers: request.headers });
      if (error) {
        throw new Response(error.value.message, {
          status: error.status,
        });
      }
      const { reservation, events } = data;
      return { events, reservation };
    })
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
