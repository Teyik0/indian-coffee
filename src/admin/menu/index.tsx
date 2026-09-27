import { defineRoute } from "@teyik0/furin";
import { MenuManager } from "@/components/admin/menu-manager";
import { AdminPage } from "@/components/admin/page-shell";
import { api } from "@/lib/client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .loader(async ({ request, redirect }) => {
    const { data: categories, error } = await api().admin.menu.get({
      fetch: { signal: request.signal },
      headers: request.headers,
    });
    if ([401, 403].includes(error?.status ?? 0)) {
      throw redirect("/admin/login", 302);
    }
    if (error) {
      throw new Response(error.value.message, {
        status: error.status,
      });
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
  })
  .head(() => ({
    meta: [
      { title: "La carte · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ categories, total }) => (
    <AdminPage
      description={`${total} plats répartis dans ${categories.length} catégories. Toute modification est publiée immédiatement sur le site.`}
      title="La carte"
    >
      <MenuManager initialCategories={categories} />
    </AdminPage>
  ));
