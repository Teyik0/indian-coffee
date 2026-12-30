import { defineRoute } from "@teyik0/furin";
import { OfficeSidebar } from "../components/office-sidebar";
import { SidebarInset, SidebarProvider } from "../components/ui/sidebar";
import { Unavailable } from "../components/unavailable";
import { readOffice } from "../lib/catalog";
import { load } from "../lib/load";

export const route = defineRoute("/admin/(bureau)")
  .config({ mode: "ssr", staleTime: 60_000 })
  .loader(async ({ redirect, request }) => {
    const { failed, value } = await load({ redirect, request }, readOffice);
    return { failed, office: value };
  })
  .layout(({ children, failed, office }) => (
    <SidebarProvider>
      <OfficeSidebar office={office} />
      <SidebarInset>
        {office ? children : <Unavailable reason={failed} />}
      </SidebarInset>
    </SidebarProvider>
  ));
