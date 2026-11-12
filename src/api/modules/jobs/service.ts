import { and, asc, eq, inArray, lte, or } from "drizzle-orm";
import * as v from "valibot";
import { db } from "@/api/lib/db";
import { env } from "@/api/lib/env";
import { getResend } from "@/api/lib/resend";
import { getUploadThing } from "@/api/lib/uploadthing";
import { reservations } from "@/db/schema/reservations";
import { outboxJobs } from "@/db/schema/system";
import { createJobDrainer } from "./drain";
import { EmailJobSchema, MediaDeleteJobSchema } from "./model";

function emailCopy(template: string, reference: string) {
  if (template === "reservation-received") {
    return {
      subject: `Demande de réservation ${reference}`,
      text: `Nous avons bien reçu votre demande ${reference}. Elle reste soumise à confirmation par notre équipe.`,
    };
  }
  if (template === "reservation-confirmed") {
    return {
      subject: `Réservation ${reference} confirmée`,
      text: `Votre réservation ${reference} est confirmée.`,
    };
  }
  if (template === "reservation-declined") {
    return {
      subject: `Réservation ${reference}`,
      text: `Nous ne pouvons malheureusement pas confirmer la demande ${reference}.`,
    };
  }
  return {
    subject: `Nouvelle réservation ${reference}`,
    text: `Une nouvelle demande ${reference} attend votre confirmation dans l’administration.`,
  };
}

async function processJob(
  job: typeof outboxJobs.$inferSelect,
  signal: AbortSignal
) {
  if (job.kind === "MEDIA_DELETE") {
    const payload = v.parse(MediaDeleteJobSchema, job.payload);
    const uploadThing = await getUploadThing();
    if (!uploadThing) {
      throw new Error("UploadThing is not configured");
    }
    const result = await uploadThing.deleteFiles(payload.keys);
    if (!result.success) {
      throw new Error("UploadThing deletion was rejected");
    }
    return;
  }

  const payload = v.parse(EmailJobSchema, job.payload);
  const resend = getResend();
  if (!resend) {
    throw new Error("Resend is not configured");
  }
  const reservation = await db
    .select({ id: reservations.id })
    .from(reservations)
    .where(eq(reservations.id, payload.reservationId))
    .limit(1);
  if (!reservation[0]) {
    throw new Error("Reservation was not found");
  }
  const copy = emailCopy(payload.template, payload.reference);
  const response = await resend.emails.send(
    {
      from: env.RESEND_FROM,
      subject: copy.subject,
      text: copy.text,
      to: payload.to,
    },
    { idempotencyKey: job.dedupeKey, signal }
  );
  if (response.error) {
    throw new Error(response.error.message);
  }
}

const JOB_CLAIM_LIMIT = 10;
const JOB_LEASE_MS = 60_000;

export function claimOutboxJobs(now = new Date(), limit = JOB_CLAIM_LIMIT) {
  const staleBefore = new Date(now.getTime() - JOB_LEASE_MS);

  return db.transaction(async (tx) => {
    const jobs = await tx
      .select()
      .from(outboxJobs)
      .where(
        or(
          and(
            eq(outboxJobs.state, "PENDING"),
            lte(outboxJobs.nextAttemptAt, now)
          ),
          and(
            eq(outboxJobs.state, "PROCESSING"),
            lte(outboxJobs.lockedAt, staleBefore)
          )
        )
      )
      .orderBy(asc(outboxJobs.createdAt))
      .limit(limit)
      .for("update", { skipLocked: true });

    if (jobs.length === 0) {
      return [];
    }

    const ids = jobs.map(({ id }) => id);
    await tx
      .update(outboxJobs)
      .set({ lockedAt: now, state: "PROCESSING" })
      .where(inArray(outboxJobs.id, ids));

    return jobs.map((job) => ({
      ...job,
      lockedAt: now,
      state: "PROCESSING" as const,
    }));
  });
}

export const jobService = createJobDrainer({
  async claim() {
    const [job] = await claimOutboxJobs(new Date(), 1);
    return job;
  },
  process: processJob,
  async complete(job) {
    await db
      .update(outboxJobs)
      .set({
        lastError: null,
        lockedAt: null,
        processedAt: new Date(),
        state: "DONE",
      })
      .where(
        and(
          eq(outboxJobs.id, job.id),
          eq(outboxJobs.state, "PROCESSING"),
          eq(outboxJobs.lockedAt, job.lockedAt)
        )
      );
  },
  async fail(job, error) {
    const attempts = job.attempts + 1;
    await db
      .update(outboxJobs)
      .set({
        attempts,
        lastError:
          error instanceof Error
            ? error.message.slice(0, 500)
            : "Unknown error",
        lockedAt: null,
        nextAttemptAt: new Date(
          Date.now() + Math.min(60, 2 ** attempts) * 60_000
        ),
        state: attempts >= 10 ? "FAILED" : "PENDING",
      })
      .where(
        and(
          eq(outboxJobs.id, job.id),
          eq(outboxJobs.state, "PROCESSING"),
          eq(outboxJobs.lockedAt, job.lockedAt)
        )
      );
  },
});
