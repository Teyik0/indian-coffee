import type { ReactNode } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./ui/breadcrumb";
import { Separator } from "./ui/separator";
import { SidebarTrigger } from "./ui/sidebar";

/** The frame of a page: where the member is, and the main thing to do there. */
export const Desk = ({
  action,
  children,
  lead,
  notice,
  title,
}: {
  action: ReactNode;
  children: ReactNode;
  lead: string;
  /** What was just done, read aloud by a screen reader. */
  notice: string;
  title: string;
}) => (
  <>
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator
        className="mr-1 data-vertical:h-4 data-vertical:self-center"
        orientation="vertical"
      />
      <Breadcrumb className="hidden sm:block">
        <BreadcrumbList>
          <BreadcrumbItem>Restaurant</BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className="ml-auto">{action}</div>
    </header>
    <div className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {title}
        </h1>
        <p className="mt-0.5 text-muted-foreground">{lead}</p>
        <p className="font-medium text-leaf empty:hidden" role="status">
          {notice}
        </p>
      </div>
      {children}
    </div>
  </>
);
