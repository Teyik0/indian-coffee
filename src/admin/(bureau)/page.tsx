import { defineRoute } from "@teyik0/furin";
import { t } from "elysia";
import { MenuDesk } from "./components/menu-desk";

export const route = defineRoute("/admin/(bureau)/")
  .config({
    mode: "ssr",
    query: t.Object({ categorie: t.Optional(t.String({ maxLength: 40 })) }),
  })
  .head(() => ({ meta: [{ title: "La carte · Back-office Indian Coffee" }] }))
  .page(({ office, query }) =>
    office ? <MenuDesk group={query.categorie ?? null} office={office} /> : null
  );
