import { defineRoute } from "@teyik0/furin";
import { AdminPage } from "@/components/admin/page-shell";
import { ReservationManager } from "@/components/admin/reservation-manager";
import { api } from "@/lib/client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .loader(async ({ request, redirect }) => {
    // Les demandes à confirmer sont triées par échéance croissante : on traite
    // d'abord ce qui arrive le plus tôt.
    const { data: result, error } = await api().admin.reservations.get({
      fetch: { signal: request.signal },
      headers: request.headers,
      query: {
        order: "asc",
        page: 1,
        pageSize: 25,
        status: ["PENDING"],
      },
    });
    if ([401, 403].includes(error?.status ?? 0)) {
      throw redirect("/admin/login", 302);
    }
    if (error) {
      throw new Response(
        error.status === 422 ? "La requête a échoué." : error.value.message,
        {
          status: error.status,
        }
      );
    }
    return { result };
  })
  .head(() => ({
    meta: [
      { title: "Réservations · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ result }) => (
    <AdminPage
      description="Confirmez ou refusez les demandes. Chaque décision envoie un courriel au client et reste tracée dans le journal."
      title="Réservations"
    >
      <ReservationManager initialResult={result} />
    </AdminPage>
  ));
