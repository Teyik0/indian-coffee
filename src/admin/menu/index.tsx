import { defineRoute } from "@teyik0/furin";
import { Await, defer } from "@teyik0/furin/client";
import { Suspense } from "react";
import { MenuManager } from "@/components/admin/menu-manager";
import { AdminPage } from "@/components/admin/page-shell";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import { api } from "@/lib/client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .loader(({ request }) => {
    const menuData = (async () => {
      const { data: categories, error } = await api.admin.menu.get({
        fetch: { signal: request.signal },
        headers: request.headers,
      });
      if (error) {
        throw error;
      }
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
    })();
    return defer({ menuData });
  })
  .head(() => ({
    meta: [
      { title: "La carte · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ menuData }) => (
    <Suspense fallback={<AdminPageSkeleton title="La carte" variant="menu" />}>
      <Await resolve={menuData}>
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
