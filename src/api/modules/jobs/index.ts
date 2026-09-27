import { Elysia, problem } from "elysia";
import { env } from "@/api/lib/env";
import { jobService } from "@/api/modules/jobs/service";

export const jobsRouter = new Elysia({
  name: "internal-jobs",
  prefix: "/internal/jobs",
}).get("/drain", ({ headers }) => {
  if (
    !env.CRON_SECRET ||
    headers.authorization !== `Bearer ${env.CRON_SECRET}`
  ) {
    return problem(401, {
      code: "UNAUTHORIZED",
      detail: "Signature cron invalide.",
    });
  }
  return jobService.drain();
});
