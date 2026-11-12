import { afterAll, expect, spyOn, test } from "bun:test";
import { furinSync } from "@teyik0/furin";
import { drizzleSyncAdapter } from "@teyik0/furin/sync/drizzle";
import { eq } from "drizzle-orm";
import { Elysia, problem } from "elysia";
import { db, sqlClient } from "@/api/lib/db";
import { jobService } from "@/api/modules/jobs/service";
import { menuService } from "@/api/modules/menu/service";
import { menuCategories } from "@/db/schema/menu";
import { api } from "@/lib/client";

// Exercise atomic writes/replays without sending unrelated queued emails.
const drainSpy = spyOn(jobService, "drain").mockResolvedValue({
  failed: 0,
  processed: 0,
});
afterAll(() => drainSpy.mockRestore());

const idempotencyKey = `sync-e2e-${crypto.randomUUID()}`;
const email = `${idempotencyKey}@indiancoffee.test`;
let reservationId: string | undefined;

function futureReservationDate() {
  return new Intl.DateTimeFormat("fr-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "Europe/Paris",
    year: "numeric",
  }).format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
}

const reservation = {
  consent: true,
  email,
  fullName: "Replay Sync",
  message: "",
  occasion: "",
  partySize: 2,
  phone: "0612345678",
  requestedDate: futureReservationDate(),
  requestedTime: "19:30",
  website: "",
};

const requestOptions = {
  headers: {
    "Idempotency-Key": idempotencyKey,
    "x-forwarded-for": `e2e-${idempotencyKey}`,
  },
};

async function cleanup() {
  if (reservationId) {
    await sqlClient`
      DELETE FROM outbox_jobs
      WHERE payload->>'reservationId' = ${reservationId}
    `;
    await sqlClient`DELETE FROM reservations WHERE id = ${reservationId}`;
  }
  await sqlClient`
    DELETE FROM furin_sync.mutations
    WHERE namespace = 'indian-coffee'
      AND mutation_key = ${`POST:/api/reservations:${idempotencyKey}`}
  `;
}

afterAll(() => sqlClient.close({ timeout: 0 }));

test("Drizzle rolls back business writes and sync together, then replays a committed retry", async () => {
  const namespace = `atomic-e2e-${crypto.randomUUID()}`;
  const slug = namespace;
  let reject = true;
  let executions = 0;
  const adapter = drizzleSyncAdapter({ db, namespace });
  const app = new Elysia()
    .use(furinSync({ adapter, principal: () => "atomic-e2e" }))
    .post("/atomic", ({ mutation, invalidate }) =>
      mutation(async (tx) => {
        invalidate("/api/menu");
        executions += 1;
        const category = await menuService.createCategory(tx, {
          description: "",
          name: "Atomic sync test",
          slug,
          isVisible: false,
        });
        return reject
          ? problem(409, { detail: "Reject after the write" })
          : category;
      })
    );
  const request = () =>
    new Request("http://localhost/atomic", {
      method: "POST",
      headers: { "Idempotency-Key": namespace },
    });
  try {
    const cursor = await adapter.currentCursor();
    const rejected = await app.handle(request());
    expect(rejected.status).toBe(409);
    expect(rejected.headers.get("x-furin-queries")).toBeNull();
    expect(
      await db
        .select()
        .from(menuCategories)
        .where(eq(menuCategories.slug, slug))
    ).toHaveLength(0);
    expect(await adapter.currentCursor()).toBe(cursor);
    const mutations =
      await sqlClient`SELECT state FROM furin_sync.mutations WHERE namespace = ${namespace}`;
    expect(mutations).toHaveLength(0);

    reject = false;
    const committed = await app.handle(request());
    expect(committed.status).toBe(200);
    expect(
      JSON.parse(committed.headers.get("x-furin-queries") ?? "[]")
    ).toContainEqual({ id: "/api/menu", scope: {} });
    const body = await committed.json();
    const committedCursor = await adapter.currentCursor();
    expect(committedCursor).not.toBe(cursor);
    expect(
      (await adapter.readChanges({ after: cursor, limit: 10 })).changes
    ).toHaveLength(1);
    const replay = await app.handle(request());
    expect(replay.status).toBe(200);
    expect(await replay.json()).toEqual(body);
    expect(executions).toBe(2);
    expect(await adapter.currentCursor()).toBe(committedCursor);
    expect(
      await db
        .select()
        .from(menuCategories)
        .where(eq(menuCategories.slug, slug))
    ).toHaveLength(1);
  } finally {
    await db.delete(menuCategories).where(eq(menuCategories.slug, slug));
    await sqlClient`DELETE FROM furin_sync.mutations WHERE namespace = ${namespace}`;
    await sqlClient`DELETE FROM furin_sync.changes WHERE namespace = ${namespace}`;
    await sqlClient`DELETE FROM furin_sync.streams WHERE namespace = ${namespace}`;
  }
});

test("PostgreSQL sync replays one mutation and rejects a different payload", async () => {
  try {
    const cursorRows = await sqlClient<
      { current_cursor: string | number | bigint }[]
    >`
    SELECT current_cursor
    FROM furin_sync.streams
    WHERE namespace = 'indian-coffee'
  `;
    const previousCursor = cursorRows[0]?.current_cursor ?? 0;

    const calendar = await api.reservations.calendar.get.live({
      query: { from: futureReservationDate(), days: 14 },
    });
    const day = calendar.data?.days.find((entry) => !entry.isClosed)?.day;
    if (!day) {
      throw new Error("No open day available for the sync replay test");
    }
    const availability = await api.reservations.availability.get.live({
      query: { date: day },
    });
    const slot = availability.data?.slots[0]?.time;
    if (!slot) {
      throw new Error("No bookable slot available for the sync replay test");
    }
    reservation.requestedDate = day;
    reservation.requestedTime = slot;

    const first = await api.reservations.post(reservation, requestOptions);
    expect(first.status).toBe(201);
    if (first.error) {
      throw first.response;
    }
    reservationId = first.data.reservation.id;

    const changes = await sqlClient<
      { invalidations: { kind: string; tags?: string[] }[] }[]
    >`
      SELECT invalidations
      FROM furin_sync.changes
      WHERE namespace = 'indian-coffee'
        AND cursor > ${previousCursor}
      ORDER BY cursor
    `;
    const queries = JSON.parse(
      first.response.headers.get("x-furin-queries") ?? "[]"
    ) as { id: string }[];
    expect(queries.map(({ id }) => id)).toContain("/api/reservations/calendar");
    expect(queries.map(({ id }) => id)).toContain("/api/admin/reservations");
    expect(
      changes.some(({ invalidations }) =>
        invalidations.some(
          ({ kind, tags }) => kind === "tags" && (tags?.length ?? 0) > 0
        )
      )
    ).toBe(true);

    const replay = await api.reservations.post(reservation, requestOptions);
    expect(replay.status).toBe(201);
    if (replay.error) {
      throw replay.response;
    }
    expect(replay.data.reservation.id).toBe(reservationId);

    const conflict = await api.reservations.post(
      { ...reservation, partySize: 3 },
      requestOptions
    );
    const conflictValue = conflict.error?.value as
      | { code?: string }
      | undefined;
    expect(conflict.status).toBe(409);
    expect(conflictValue?.code).toBe("FURIN_IDEMPOTENCY_MISMATCH");
  } finally {
    await cleanup();
  }
});
