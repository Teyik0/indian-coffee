import { defineRoute } from "@teyik0/furin";
import { Await } from "@teyik0/furin/client";
import { Suspense } from "react";
import { GalleryManager } from "@/components/admin/gallery-manager";
import { MediaUploadForm } from "@/components/admin/media-upload-form";
import { AdminPage } from "@/components/admin/page-shell";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { api } from "@/lib/client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .requestLoader(async ({ request }) => {
    const { data: gallery, error } = await api().admin.gallery.get({
      fetch: { signal: request.signal },
      headers: request.headers,
      query: { page: 1, pageSize: 24 },
    });
    if (error) {
      throw new Response(
        error.status === 422 ? "La requête a échoué." : error.value.message,
        {
          status: error.status,
        }
      );
    }
    return { gallery };
  })
  .loader(() => ({}))
  .head(() => ({
    meta: [
      { title: "Galerie · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ requestData }) => (
    <Suspense
      fallback={<AdminPageSkeleton title="Galerie" variant="gallery" />}
    >
      <Await resolve={requestData}>
        {({ gallery }) => <GalleryPage gallery={gallery} />}
      </Await>
    </Suspense>
  ));

function GalleryPage({
  gallery,
}: {
  gallery: Awaited<
    ReturnType<NonNullable<typeof route.requestLoader>>
  >["gallery"];
}) {
  return (
    <AdminPage
      description={`${gallery.total} images. Trois formats WebP et un aperçu flouté sont générés automatiquement à l’envoi.`}
      title="Galerie"
    >
      <div className="grid gap-6 xl:grid-cols-[1fr_20rem] xl:items-start">
        <GalleryManager
          collections={gallery.collections}
          initialEntries={gallery.entries}
          initialPage={gallery.page}
          initialPageCount={gallery.pageCount}
          initialTotal={gallery.total}
        />
        <Card className="xl:sticky xl:top-20">
          <CardHeader>
            <CardTitle>Ajouter une image</CardTitle>
            <CardDescription>
              15 Mo maximum. Les doublons sont détectés par empreinte.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MediaUploadForm />
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  );
}
