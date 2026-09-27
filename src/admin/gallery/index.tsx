import { defineRoute } from "@teyik0/furin";
import { GalleryManager } from "@/components/admin/gallery-manager";
import { MediaUploadForm } from "@/components/admin/media-upload-form";
import { AdminPage } from "@/components/admin/page-shell";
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
  .loader(async ({ request, redirect }) => {
    const { data: gallery, error } = await api().admin.gallery.get({
      fetch: { signal: request.signal },
      headers: request.headers,
      query: { page: 1, pageSize: 24 },
    });
    if ([401, 403].includes(error?.status ?? 0)) {
      throw redirect("/admin/login", 302);
    }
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
  .head(() => ({
    meta: [
      { title: "Galerie · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ gallery }) => <GalleryPage gallery={gallery} />);

function GalleryPage({
  gallery,
}: {
  gallery: Awaited<ReturnType<NonNullable<typeof route.loader>>>["gallery"];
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
