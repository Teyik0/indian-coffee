import { Elysia } from "elysia";
import { mediaService } from "@/api/modules/media/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import { MediaUploadSchema } from "./model";

export const mediaRouter = new Elysia({
  name: "admin-media",
  prefix: "/api/admin/media",
})
  .use(betterAuthPlugin)
  .post(
    "/",
    {
      body: MediaUploadSchema,
      onlyAdmin: true,
      parse: "formdata",
      sync: false,
    },
    // La promesse était passée telle quelle à `status()` : le client recevait
    // une enveloppe non résolue et ne pouvait pas lire l'identifiant du média.
    async ({ body, status }) =>
      status(201, await mediaService.upload(body.file, body.alt))
  );
