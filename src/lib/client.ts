import { treaty } from "@elysia/eden";
import { createIsomorphicFn } from "@teyik0/furin";
import { furinSync } from "@teyik0/furin/client";
import { createAuthClient } from "better-auth/react";
import { type Api, apiPlugin } from "@/api";

let browserAuth: ReturnType<typeof createAuthClient> | undefined;

export function authClient() {
  browserAuth ??= createAuthClient();
  return browserAuth;
}

export const api = createIsomorphicFn()
  .server(() => treaty(apiPlugin, { parseDate: false }).use(furinSync).api)
  .client(
    () =>
      treaty<Api>(window.location.origin, {
        fetch: { cache: "no-store", credentials: "include" },
        parseDate: false,
      }).use(furinSync).api
  )();
