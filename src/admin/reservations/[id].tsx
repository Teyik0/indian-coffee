import { defineRoute } from "@teyik0/furin";
import { Await, defer } from "@teyik0/furin/client";
import { ArrowLeftIcon } from "lucide-react";
import { Suspense } from "react";
import * as v from "valibot";
import { AdminLink } from "@/components/admin/admin-link";
import { AdminPage } from "@/components/admin/page-shell";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import { ReservationDetail } from "@/components/admin/reservation-detail";
import { adminRoutes } from "@/components/admin/routes";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client";
import { routeParams } from "@/lib/route-params";

const paramsSchema = routeParams(v.object({ id: v.string() }));

export const route = defineRoute("/admin/reservations/[id]")
  .config({
    mode: "ssr",
    params: paramsSchema,
  })
  .loader(({ request, params }) => {
    const detail = (async () => {
      const { data, error } = await api.admin
        .reservations({ id: params.id })
        .get.live({
          fetch: { signal: request.signal },
          headers: request.headers,
        });

      if (error) {
        throw error;
      }
      return data;
    })();
    return defer({ detail });
  })
  .head(() => ({
    meta: [
      { title: "Réservation · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ detail }) => (
    <Suspense fallback={<AdminPageSkeleton variant="form" />}>
      <Await resolve={detail}>
        {({ reservation, events }) => (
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
        )}
      </Await>
    </Suspense>
  ));
