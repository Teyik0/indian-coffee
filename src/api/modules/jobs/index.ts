import { waitUntil } from "@vercel/functions";
import { Elysia, ElysiaStatus } from "elysia";
import { jobService } from "@/api/modules/jobs/service";

export const deferredJobs = new Elysia({ name: "deferred-jobs" }).macro({
  drainJobs: {
    afterHandle({ defer, responseValue, set }) {
      const status =
        responseValue instanceof Response ||
        responseValue instanceof ElysiaStatus
          ? responseValue.status
          : Number(set.status ?? 200);
      if (status >= 400) {
        return;
      }
      // `defer` runs after the response is sent. Serverless hosts may freeze
      // the instance at that point, so register the drain with the platform
      // while the request context still exists (a no-op outside Vercel).
      const drained = Promise.withResolvers<void>();
      waitUntil(drained.promise);
      defer(async () => {
        try {
          await jobService.drain();
        } finally {
          drained.resolve();
        }
      });
    },
  },
});
