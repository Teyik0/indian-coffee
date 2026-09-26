import { defineRoute, notFound } from "@teyik0/furin";
import * as v from "valibot";
import { routeParams } from "@/lib/route-params";
import { route as rootRoute } from "./root";

export const route = defineRoute()
  .config({
    layout: rootRoute,
    mode: "ssr",
    params: routeParams(v.object({ "*": v.string() })),
  })
  .loader(() =>
    notFound({ message: "La page demandée a peut-être quitté la carte." })
  )
  .page(() => null);
