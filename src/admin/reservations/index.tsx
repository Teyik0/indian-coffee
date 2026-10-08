import { defineRoute } from "@teyik0/furin";
import { Await, defer } from "@teyik0/furin/client";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/page-shell";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import { ReservationManager } from "@/components/admin/reservation-manager";
import { api } from "@/lib/client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .loader(({ request }) => {
    const result = (async () => {
      const { data, error } = await api.admin.reservations.get({
        fetch: { signal: request.signal },
        headers: request.headers,
        query: {
          order: "asc",
          page: 1,
          pageSize: 25,
          status: ["PENDING"],
        },
      });
      if (error) {
        throw error;
      }
      return data;
    })();
    return defer({ result });
  })
  .head(() => ({
    meta: [
      { title: "Réservations · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ result }) => (
    <Suspense fallback={<AdminPageSkeleton title="Réservations" />}>
      <Await resolve={result}>
        {(value) => (
          <AdminPage
            description="Confirmez ou refusez les demandes. Chaque décision envoie un courriel au client et reste tracée dans le journal."
            title="Réservations"
          >
            <ReservationManager initialResult={value} />
          </AdminPage>
        )}
      </Await>
    </Suspense>
  ));
