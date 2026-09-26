import type { ReactNode } from "react";
import { AdminPage } from "@/components/admin/page-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type SkeletonVariant =
  | "dashboard"
  | "table"
  | "menu"
  | "gallery"
  | "hours"
  | "form";

const THREE = [0, 1, 2];
const FOUR = [0, 1, 2, 3];
const SIX = [0, 1, 2, 3, 4, 5];
const SEVEN = [0, 1, 2, 3, 4, 5, 6];

function SkeletonCard({ rows = 3 }: { rows?: number }) {
  return (
    <Card>
      <CardHeader className="gap-3">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-3 w-3/5 max-w-72" />
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {SEVEN.slice(0, rows).map((row) => (
          <div className="flex items-center gap-4" key={row}>
            <Skeleton className="h-10 min-w-0 flex-1" />
            <Skeleton className="hidden h-10 w-24 sm:block" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function SkeletonTabs() {
  return (
    <div className="flex flex-wrap gap-2">
      {THREE.map((index) => (
        <Skeleton className="h-9 w-24 rounded-lg" key={index} />
      ))}
    </div>
  );
}

function SkeletonTable() {
  return (
    <div className="flex flex-col gap-5">
      <SkeletonTabs />
      <div className="flex flex-wrap gap-3">
        <Skeleton className="h-9 w-full max-w-72" />
        <Skeleton className="h-9 w-28" />
      </div>
      <Card>
        <CardContent className="flex flex-col gap-4 pt-6">
          {SIX.map((index) => (
            <div className="flex items-center gap-4" key={index}>
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-3/5 max-w-64" />
                <Skeleton className="h-3 w-2/5 max-w-40" />
              </div>
              <Skeleton className="hidden h-7 w-20 sm:block" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function SkeletonDashboard() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {FOUR.map((index) => (
          <Card key={index}>
            <CardContent className="flex flex-col gap-4 pt-5">
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-10 w-16" />
              <Skeleton className="h-3 w-4/5" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <SkeletonCard rows={4} />
        <SkeletonCard rows={3} />
      </div>
      <SkeletonCard rows={3} />
    </div>
  );
}

function SkeletonGallery() {
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_20rem] xl:items-start">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {SIX.map((index) => (
          <Card key={index}>
            <Skeleton className="aspect-4/3 w-full rounded-b-none" />
            <CardContent className="flex flex-col gap-2 pt-4">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3 w-1/2" />
            </CardContent>
          </Card>
        ))}
      </div>
      <SkeletonCard rows={2} />
    </div>
  );
}

function SkeletonForm() {
  return (
    <div className="flex flex-col gap-6">
      <SkeletonTabs />
      <SkeletonCard rows={5} />
    </div>
  );
}

function SkeletonHours() {
  return (
    <div className="flex flex-col gap-6">
      <SkeletonCard rows={7} />
      <SkeletonCard rows={2} />
    </div>
  );
}

function SkeletonMenu() {
  return (
    <div className="flex flex-col gap-5">
      <SkeletonTabs />
      <div className="flex flex-wrap gap-3">
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-9 w-28" />
      </div>
      <SkeletonCard rows={5} />
    </div>
  );
}

export function AdminPageSkeleton({
  title,
  variant = "table",
}: {
  title?: string;
  variant?: SkeletonVariant;
}) {
  let content: ReactNode;
  switch (variant) {
    case "dashboard":
      content = <SkeletonDashboard />;
      break;
    case "gallery":
      content = <SkeletonGallery />;
      break;
    case "hours":
      content = <SkeletonHours />;
      break;
    case "form":
      content = <SkeletonForm />;
      break;
    case "menu":
      content = <SkeletonMenu />;
      break;
    default:
      content = <SkeletonTable />;
  }

  return (
    <AdminPage title={title ?? <Skeleton className="h-9 w-56" />}>
      <div aria-busy="true" role="status">
        <span className="sr-only">Chargement de la page…</span>
        <div aria-hidden="true">{content}</div>
      </div>
    </AdminPage>
  );
}
