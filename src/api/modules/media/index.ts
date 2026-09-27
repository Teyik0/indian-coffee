import { Elysia, ElysiaStatus } from "elysia";
import { mediaService } from "@/api/modules/media/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import { MediaUploadSchema } from "./model";

export const mediaRouter = new Elysia({
  name: "admin-media",
  prefix: "/admin/media",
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
    async ({ body, status }) => {
      const result = await mediaService.upload(body.file, body.alt);
      return result instanceof ElysiaStatus ? result : status(201, result);
    }
  );
