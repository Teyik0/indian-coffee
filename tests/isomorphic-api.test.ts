import { afterAll, expect, spyOn, test } from "bun:test";
import { treaty } from "@elysia/eden";
import { apiPlugin } from "@/api";
import { jobService } from "@/api/modules/jobs/service";
import { api } from "@/lib/client";
import { sync } from "@/sync";

// These tests must not deliver the database's existing email/media backlog.
const drainSpy = spyOn(jobService, "drain").mockResolvedValue({
  failed: 0,
  processed: 0,
});
afterAll(() => drainSpy.mockRestore());

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

test("the Furin client preserves civil dates for availability queries", async () => {
  const calendar = await api.reservations.calendar.get.live({
    query: { days: 1 },
  });
  expect(calendar.error).toBeNull();
  const day = calendar.data?.days[0]?.day;
  expect(day).toMatch(ISO_DAY_PATTERN);
  const availability = await api.reservations.availability.get.live({
    query: { date: day as string },
  });
  expect(availability.error).toBeNull();
  expect(availability.data?.day).toBe(day);
});

test("server-side Eden calls execute in-process without localhost fetch", async () => {
  const fetchSpy = spyOn(globalThis, "fetch");

  try {
    const { data, error } = await api.health.get.live();
    expect(error).toBeNull();
    expect(data?.status).toBe("ok");
    expect(fetchSpy).not.toHaveBeenCalled();
  } finally {
    fetchSpy.mockRestore();
  }
});

test("synchronized mutations generate a fallback key for plain Eden clients", async () => {
  const beginSpy = spyOn(sync.adapter, "beginMutation");
  try {
    const result = await treaty(apiPlugin).api.reservations.post({
      consent: true,
      email: "client@example.com",
      fullName: "Client Test",
      message: "",
      occasion: "",
      partySize: 2,
      phone: "0612345678",
      requestedDate: "2027-01-15",
      requestedTime: "19:30",
      website: "honeypot",
    });

    expect(result.status).toBe(201);
    expect(beginSpy).toHaveBeenCalledTimes(1);
    expect(
      beginSpy.mock.calls[0]?.[0].key.slice("POST:/api/reservations:".length)
    ).toMatch(UUID_PATTERN);
  } finally {
    beginSpy.mockRestore();
  }
});

test("the Furin client supplies an idempotency key to a mutation", async () => {
  const beginSpy = spyOn(sync.adapter, "beginMutation");

  try {
    const result = await api.reservations.post({
      consent: true,
      email: "client@example.com",
      fullName: "Client Test",
      message: "",
      occasion: "",
      partySize: 2,
      phone: "0612345678",
      requestedDate: "2027-01-15",
      requestedTime: "19:30",
      website: "honeypot",
    });

    expect(result.status).toBe(201);
    expect(beginSpy).toHaveBeenCalledTimes(1);
    const key = beginSpy.mock.calls[0]?.[0].key;
    expect(key?.slice("POST:/api/reservations:".length)).toMatch(UUID_PATTERN);
  } finally {
    beginSpy.mockRestore();
  }
});

test("a replayed reservation also schedules deferred catch-up", async () => {
  const options = {
    headers: { "Idempotency-Key": `deferred-replay-${crypto.randomUUID()}` },
  };
  const payload = {
    consent: true,
    email: "deferred@example.com",
    fullName: "Deferred Test",
    message: "",
    occasion: "",
    partySize: 2,
    phone: "0612345678",
    requestedDate: "2027-01-15",
    requestedTime: "19:30",
    website: "honeypot",
  };
  expect((await api.reservations.post(payload, options)).status).toBe(201);
  await Bun.sleep(0);
  drainSpy.mockClear();
  expect((await api.reservations.post(payload, options)).status).toBe(201);
  await Bun.sleep(0);
  expect(drainSpy).toHaveBeenCalledTimes(1);
});
