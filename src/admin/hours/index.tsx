import { defineRoute } from "@teyik0/furin";
import { Await } from "@teyik0/furin/client";
import { Suspense } from "react";
import { HoursManager } from "@/components/admin/hours-manager";
import { AdminPage } from "@/components/admin/page-shell";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .requestLoader(async ({ request }) => {
    const [contentResult, exceptionsResult, weekResult] = await Promise.all([
      api().admin.content.get({
        fetch: { signal: request.signal },
        headers: request.headers,
      }),
      api().admin.content["special-hours"].get({
        fetch: { signal: request.signal },
        headers: request.headers,
      }),
      api().admin.content.hours.get({
        fetch: { signal: request.signal },
        headers: request.headers,
      }),
    ]);
    if (contentResult.error) {
      throw new Response(contentResult.error.value.message, {
        status: contentResult.error.status,
      });
    }
    if (exceptionsResult.error) {
      throw new Response(exceptionsResult.error.value.message, {
        status: exceptionsResult.error.status,
      });
    }
    if (weekResult.error) {
      throw new Response(weekResult.error.value.message, {
        status: weekResult.error.status,
      });
    }
    return {
      exceptions: exceptionsResult.data,
      openState: contentResult.data.openState,
      week: weekResult.data,
    };
  })
  .loader(() => ({}))
  .head(() => ({
    meta: [
      { title: "Horaires · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ requestData }) => (
    <Suspense fallback={<AdminPageSkeleton title="Horaires" variant="hours" />}>
      <Await resolve={requestData}>{(data) => <HoursPage {...data} />}</Await>
    </Suspense>
  ));

function HoursPage({
  week,
  exceptions,
  openState,
}: Awaited<ReturnType<NonNullable<typeof route.requestLoader>>>) {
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
