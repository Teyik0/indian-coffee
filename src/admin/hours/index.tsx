import { defineRoute } from "@teyik0/furin";
import { HoursManager } from "@/components/admin/hours-manager";
import { AdminPage } from "@/components/admin/page-shell";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .loader(async ({ request, redirect }) => {
    const [contentResult, exceptionsResult] = await Promise.all([
      api().content.get({
        fetch: { signal: request.signal },
      }),
      api().admin.content["special-hours"].get({
        fetch: { signal: request.signal },
        headers: request.headers,
      }),
    ]);
    if (
      [contentResult.error, exceptionsResult.error].some(
        (error) => error?.status === 401 || error?.status === 403
      )
    ) {
      throw redirect("/admin/login", 302);
    }
    if (contentResult.error) {
      throw new Response(contentResult.error.value.detail, {
        status: contentResult.error.status,
      });
    }
    if (exceptionsResult.error) {
      throw new Response(exceptionsResult.error.value.detail, {
        status: exceptionsResult.error.status,
      });
    }
    return {
      exceptions: exceptionsResult.data,
      openState: contentResult.data.openState,
      week: contentResult.data.week,
    };
  })
  .head(() => ({
    meta: [
      { title: "Horaires · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page((data) => <HoursPage {...data} />);

function HoursPage({
  week,
  exceptions,
  openState,
}: Awaited<ReturnType<NonNullable<typeof route.loader>>>) {
  let statusLabel = "Fermé";
  if (openState.isOpen) {
    statusLabel = `Ouvert · ferme à ${openState.closesAt}`;
  } else if (openState.nextOpensAt) {
    statusLabel = `Fermé · réouvre ${openState.nextOpensDay} à ${openState.nextOpensAt}`;
  }

  return (
    <AdminPage
      actions={
        <Badge variant={openState.isOpen ? "secondary" : "outline"}>
          {statusLabel}
        </Badge>
      }
      description="Ces horaires pilotent l’affichage public, le badge « ouvert maintenant » et les créneaux de réservation proposés aux clients."
      title="Horaires"
    >
      <HoursManager initialExceptions={exceptions} initialWeek={week} />
    </AdminPage>
  );
}
