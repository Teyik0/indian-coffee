import { defineRoute } from "@teyik0/furin";
import { ContentForm } from "@/components/admin/content-form";
import { AdminPage } from "@/components/admin/page-shell";
import { api } from "@/lib/client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .loader(async ({ request: { signal, headers }, redirect }) => {
    const { data: content, error } = await api().admin.content.get({
      fetch: { signal },
      headers,
    });
    if ([401, 403].includes(error?.status ?? 0)) {
      throw redirect("/admin/login", 302);
    }
    if (error) {
      throw new Response(error.value.message, {
        status: error.status,
      });
    }
    return { content };
  })
  .head(() => ({
    meta: [
      { title: "Contenu · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ content }) => (
    <AdminPage
      description="Coordonnées, textes de la page d’accueil et liens sociaux. Les pages publiques se rafraîchissent dans les cinq minutes."
      title="Contenu"
    >
      <ContentForm initialContent={content} />
    </AdminPage>
  ));
