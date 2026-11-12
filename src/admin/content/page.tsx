import { defineRoute } from "@teyik0/furin";
import { Await, defer } from "@teyik0/furin/client";
import { Suspense } from "react";
import { ContentForm } from "@/components/admin/content-form";
import { AdminPage } from "@/components/admin/page-shell";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import { api } from "@/lib/client";

export const route = defineRoute("/admin/content/")
  .config({ mode: "ssr" })
  .loader(({ request: { signal } }) => {
    const content = (async () => {
      const contentResult = await api.content.get.live({ fetch: { signal } });
      if (contentResult.error) {
        throw contentResult.error;
      }
      return contentResult.data;
    })();
    return defer({ content });
  })
  .head(() => ({
    meta: [
      { title: "Contenu · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ content }) => (
    <Suspense fallback={<AdminPageSkeleton title="Contenu" variant="form" />}>
      <Await resolve={content}>
        {(value) => (
          <AdminPage
            description="Coordonnées, textes de la page d’accueil et liens sociaux. Les pages publiques se rafraîchissent dans les cinq minutes."
            title="Contenu"
          >
            <ContentForm initialContent={value} />
          </AdminPage>
        )}
      </Await>
    </Suspense>
  ));
