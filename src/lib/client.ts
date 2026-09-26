import { treaty } from "@elysia/eden";
import { createIsomorphicFn } from "@teyik0/furin";
import { createAuthClient } from "better-auth/react";
import { type Api, apiPlugin } from "@/api";
import { auth } from "@/api/plugins/better-auth.plugin";

let browserAuth: ReturnType<typeof createAuthClient> | undefined;

const getAuth = createIsomorphicFn()
  .server(() => auth)
  .client(() => {
    browserAuth ??= createAuthClient();
    return browserAuth;
  });

export const api = Object.assign(
  createIsomorphicFn()
    .server(() => treaty(apiPlugin).api)
    .client(
      () =>
        treaty<Api>(window.location.origin, {
          fetch: { cache: "no-store", credentials: "include" },
        }).api
    ),
  { auth: getAuth }
);
