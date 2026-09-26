import { expect, spyOn, test } from "bun:test";
import { api } from "@/lib/client";

test("server-side Eden calls execute in-process without localhost fetch", async () => {
  const fetchSpy = spyOn(globalThis, "fetch");

  try {
    const { data, error } = await api().health.get();
    expect(error).toBeNull();
    expect(data?.status).toBe("ok");
    expect(fetchSpy).not.toHaveBeenCalled();
  } finally {
    fetchSpy.mockRestore();
  }
});

test("synchronized mutations require an Idempotency-Key before reaching the handler", async () => {
  const result = await api().reservations.post({
    consent: true,
    email: "client@example.com",
    fullName: "Client Test",
    message: "",
    occasion: "",
    partySize: 2,
    phone: "0612345678",
    requestedDate: "2027-01-15",
    requestedTime: "19:30",
    website: "",
  });

  expect(result.status).toBe(428);
  expect(String(result.error?.value)).toBe("Missing Idempotency-Key header");
});
