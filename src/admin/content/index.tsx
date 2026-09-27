import { defineRoute } from "@teyik0/furin";
import { ContentForm } from "@/components/admin/content-form";
import { AdminPage } from "@/components/admin/page-shell";
import { api } from "@/lib/client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .loader(async ({ request: { signal, headers }, redirect }) => {
    const [sessionResult, contentResult] = await Promise.all([
      api().admin.session.get({ fetch: { signal }, headers }),
      api().content.get({ fetch: { signal } }),
    ]);
    if ([401, 403].includes(sessionResult.error?.status ?? 0)) {
      throw redirect("/admin/login", 302);
    }
    if (sessionResult.error) {
      throw new Response(sessionResult.error.value.detail, {
        status: sessionResult.error.status,
      });
    }
    if (contentResult.error) {
      throw new Response(contentResult.error.value.detail, {
        status: contentResult.error.status,
      });
    }
    return { content: contentResult.data };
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
