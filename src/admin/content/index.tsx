import { defineRoute } from "@teyik0/furin";
import { Await } from "@teyik0/furin/client";
import { Suspense } from "react";
import { requireAdminUser } from "@/api/lib/protected-admin-page";
import { ContentForm } from "@/components/admin/content-form";
import { AdminPage } from "@/components/admin/page-shell";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import { apiRequest, getApi } from "@/lib/api-client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .requestLoader(async ({ request }) => {
    const content = await apiRequest(
      (signal) =>
        getApi().api.admin.content.get({
          fetch: { signal },
          headers: request.headers,
        }),
      request.signal
    );
    return { content };
  })
  .loader(async ({ adminAccess, adminUser, redirect }) => {
    await requireAdminUser(adminUser, adminAccess, redirect, "content:write");
    return {};
  })
  .head(() => ({
    meta: [
      { title: "Contenu · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ requestData }) => (
    <Suspense fallback={<AdminPageSkeleton title="Contenu" variant="form" />}>
      <Await resolve={requestData}>
        {({ content }) => (
          <AdminPage
            description="Coordonnées, textes de la page d’accueil et liens sociaux. Les pages publiques se rafraîchissent dans les cinq minutes."
            title="Contenu"
          >
            <ContentForm initialContent={content} />
          </AdminPage>
        )}
      </Await>
    </Suspense>
  ));
