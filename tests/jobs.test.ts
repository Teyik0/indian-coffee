import { afterAll, beforeEach, expect, test } from "bun:test";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/api/lib/db";
import { claimOutboxJobs } from "@/api/modules/jobs/service";
import { outboxJobs } from "@/db/schema/system";

const dedupeKeys = [
  "test:jobs:concurrent:a",
  "test:jobs:concurrent:b",
  "test:jobs:stale",
] as const;

async function cleanup() {
  await db
    .delete(outboxJobs)
    .where(inArray(outboxJobs.dedupeKey, [...dedupeKeys]));
}

beforeEach(cleanup);
afterAll(cleanup);

test("concurrent drains cannot claim the same outbox job", async () => {
  const now = new Date();
  const inserted = await db
    .insert(outboxJobs)
    .values([
      {
        createdAt: new Date("1900-01-01T00:00:00.000Z"),
        dedupeKey: dedupeKeys[0],
        kind: "MEDIA_DELETE" as const,
        nextAttemptAt: now,
        payload: { keys: ["test-file-a"] },
      },
      {
        createdAt: new Date("1900-01-01T00:00:00.001Z"),
        dedupeKey: dedupeKeys[1],
        kind: "MEDIA_DELETE" as const,
        nextAttemptAt: now,
        payload: { keys: ["test-file-b"] },
      },
    ])
    .returning({ id: outboxJobs.id });

  const claims = await Promise.all([
    claimOutboxJobs(now, 1),
    claimOutboxJobs(now, 1),
  ]);
  const claimedIds = claims.flatMap((jobs) => jobs.map(({ id }) => id));

  expect(new Set(claimedIds)).toEqual(new Set(inserted.map(({ id }) => id)));
});

test("a stale processing lease is reclaimed", async () => {
  const now = new Date();
  const staleLock = new Date(now.getTime() - 11 * 60_000);
  const [inserted] = await db
    .insert(outboxJobs)
    .values({
      createdAt: new Date("1900-01-01T00:00:00.000Z"),
      dedupeKey: dedupeKeys[2],
      kind: "MEDIA_DELETE",
      lockedAt: staleLock,
      nextAttemptAt: staleLock,
      payload: { keys: ["test-file"] },
      state: "PROCESSING",
    })
    .returning({ id: outboxJobs.id });
  if (!inserted) {
    throw new Error("The stale outbox test job was not inserted");
  }

  const claimed = await claimOutboxJobs(now, 1);

  expect(claimed.map(({ id }) => id)).toEqual([inserted.id]);
  const [stored] = await db
    .select({ lockedAt: outboxJobs.lockedAt, state: outboxJobs.state })
    .from(outboxJobs)
    .where(eq(outboxJobs.id, inserted.id));
  expect(stored?.state).toBe("PROCESSING");
  expect(stored?.lockedAt?.getTime()).toBe(now.getTime());
});
