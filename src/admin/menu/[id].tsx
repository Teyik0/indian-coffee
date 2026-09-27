import { defineRoute } from "@teyik0/furin";
import { ArrowLeftIcon } from "lucide-react";
import * as v from "valibot";
import { AdminLink } from "@/components/admin/admin-link";
import { MenuItemForm } from "@/components/admin/menu-item-form";
import { AdminPage } from "@/components/admin/page-shell";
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
  .loader(async ({ request, redirect, params }) => {
    const { data, error } = await api()
      .admin.menu.items({ id: params.id })
      .get({ fetch: { signal: request.signal }, headers: request.headers });
    if ([401, 403].includes(error?.status ?? 0)) {
      throw redirect("/admin/login", 302);
    }
    if (error) {
      throw new Response(error.value.message, {
        status: error.status,
      });
    }
    return data;
  })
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
