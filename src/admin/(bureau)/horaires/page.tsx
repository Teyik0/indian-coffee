import { defineRoute } from "@teyik0/furin";
import { Unavailable } from "../../components/unavailable";
import { load } from "../../lib/load";
import { readOpening } from "../../lib/opening";
import { HoursDesk } from "./components/hours-desk";

export const route = defineRoute("/admin/(bureau)/horaires/")
  .config({ mode: "ssr" })
  .loader(async ({ redirect, request }) => {
    const { failed, value } = await load({ redirect, request }, readOpening);
    return {
      opening: value,
      reason:
        failed ??
        "Aucun lieu ne vend pour ce site dans Rechop : ajoutez-en un dans le dashboard, puis revenez ici.",
    };
  })
  .head(() => ({ meta: [{ title: "Horaires · Back-office Indian Coffee" }] }))
  .page(({ opening, reason }) =>
    opening ? <HoursDesk latest={opening} /> : <Unavailable reason={reason} />
  );
