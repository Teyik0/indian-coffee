import { furinSync } from "@teyik0/furin";
import { Elysia, ElysiaStatus } from "elysia";
import { mediaService } from "@/api/modules/media/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import { sync } from "@/sync";
import { MediaUploadSchema } from "./model";

export const mediaRouter = new Elysia({
  name: "admin-media",
  prefix: "/admin/media",
})
  .use(furinSync(sync))
  .use(betterAuthPlugin)
  .post(
    "/",
    {
      body: MediaUploadSchema,
      onlyAdmin: true,
      parse: "formdata",
      idempotent: false,
    },
    async ({ body, status, invalidate }) => {
      const result = await mediaService.upload(body.file, body.alt);
      if (result instanceof ElysiaStatus) {
        return result;
      }
      invalidate("/api/admin/gallery/media");
      return status(201, result);
    }
  );
