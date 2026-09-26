import { defineRoute } from "@teyik0/furin";
import { Await } from "@teyik0/furin/client";
import { Suspense } from "react";
import { requireAdminUser } from "@/api/lib/protected-admin-page";
import { MenuManager } from "@/components/admin/menu-manager";
import { AdminPage } from "@/components/admin/page-shell";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import { apiRequest, getApi } from "@/lib/api-client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .requestLoader(async ({ request }) => {
    const categories = await apiRequest(
      (signal) =>
        getApi().api.admin.menu.get({
          fetch: { signal },
          headers: request.headers,
        }),
      request.signal
    );
    const total = categories.reduce(
      (sum, category) =>
        sum +
        category.sections.reduce(
          (sectionSum, section) => sectionSum + section.items.length,
          0
        ),
      0
    );
    return { categories, total };
  })
  .loader(async ({ adminAccess, adminUser, redirect }) => {
    await requireAdminUser(adminUser, adminAccess, redirect, "menu:write");
    return {};
  })
  .head(() => ({
    meta: [
      { title: "La carte · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ requestData }) => (
    <Suspense fallback={<AdminPageSkeleton title="La carte" variant="menu" />}>
      <Await resolve={requestData}>
        {({ categories, total }) => (
          <AdminPage
            description={`${total} plats répartis dans ${categories.length} catégories. Toute modification est publiée immédiatement sur le site.`}
            title="La carte"
          >
            <MenuManager initialCategories={categories} />
          </AdminPage>
        )}
      </Await>
    </Suspense>
  ));
