import { defineRoute } from "@teyik0/furin";
import { ArrowLeftIcon } from "lucide-react";
import * as v from "valibot";
import { runProtectedAdminLoader } from "@/api/lib/protected-admin-page";
import { AdminLink } from "@/components/admin/admin-link";
import { MenuItemForm } from "@/components/admin/menu-item-form";
import { AdminPage } from "@/components/admin/page-shell";
import { adminRoutes } from "@/components/admin/routes";
import { Button } from "@/components/ui/button";
import { apiRequest, getApi } from "@/lib/api-client";
import { routeParams } from "@/lib/route-params";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({
    layout: rootRoute,
    mode: "ssr",
    params: routeParams(v.object({ id: v.string() })),
  })
  .loader(({ request, redirect, params }) =>
    runProtectedAdminLoader(redirect, () =>
      apiRequest(
        (signal) =>
          getApi()
            .api.admin.menu.items({ id: params.id })
            .get({ fetch: { signal }, headers: request.headers }),
        request.signal
      )
    )
  )
  .head(({ item }) => ({
    meta: [
      { title: `${item.name} · Administration Indian Coffee` },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ item, categoryName, sectionName }) => (
    <AdminPage
      breadcrumbs={
        <Button
          className="-ml-2 self-start"
          nativeButton={false}
          render={<AdminLink to={adminRoutes.menu} />}
          size="sm"
          variant="ghost"
        >
          <ArrowLeftIcon data-icon="inline-start" />
          Retour à la carte
        </Button>
      }
      description={`${categoryName} · ${sectionName}`}
      title={item.name}
    >
      <MenuItemForm
        categoryName={categoryName}
        item={item}
        sectionName={sectionName}
      />
    </AdminPage>
  ));
