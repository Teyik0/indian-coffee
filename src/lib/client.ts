import { createIsomorphicFn } from "@teyik0/furin";
import { createClient } from "@teyik0/furin/client";
import { createAuthClient } from "better-auth/react";
import { type Api, apiPlugin } from "@/api";

let browserAuth: ReturnType<typeof createAuthClient> | undefined;

export function authClient() {
  browserAuth ??= createAuthClient();
  return browserAuth;
}

export const api = createIsomorphicFn()
  .server(() => createClient(apiPlugin, { parseDate: false }).api)
  .client(
    () =>
      createClient<Api>(window.location.origin, {
        fetch: { cache: "no-store", credentials: "include" },
        parseDate: false,
      }).api
  )();
