import { defineRoute } from "@teyik0/furin";
import { Await } from "@teyik0/furin/client";
import { Suspense } from "react";
import { requireAdminUser } from "@/api/lib/protected-admin-page";
import { AdminPage } from "@/components/admin/page-shell";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import { ReservationManager } from "@/components/admin/reservation-manager";
import { apiRequest, getApi } from "@/lib/api-client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .requestLoader(async ({ request }) => {
    // Les demandes à confirmer sont triées par échéance croissante : on traite
    // d'abord ce qui arrive le plus tôt.
    const result = await apiRequest(
      (signal) =>
        getApi().api.admin.reservations.get({
          fetch: { signal },
          headers: request.headers,
          query: {
            order: "asc",
            page: 1,
            pageSize: 25,
            status: ["PENDING"],
          },
        }),
      request.signal
    );
    return { result };
  })
  .loader(async ({ adminAccess, adminUser, redirect }) => {
    await requireAdminUser(
      adminUser,
      adminAccess,
      redirect,
      "reservations:write"
    );
    return {};
  })
  .head(() => ({
    meta: [
      { title: "Réservations · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ requestData }) => (
    <Suspense
      fallback={<AdminPageSkeleton title="Réservations" variant="table" />}
    >
      <Await resolve={requestData}>
        {({ result }) => (
          <AdminPage
            description="Confirmez ou refusez les demandes. Chaque décision envoie un courriel au client et reste tracée dans le journal."
            title="Réservations"
          >
            <ReservationManager initialResult={result} />
          </AdminPage>
        )}
      </Await>
    </Suspense>
  ));
