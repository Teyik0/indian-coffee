import { afterEach, expect, mock, spyOn, test } from "bun:test";
import { Elysia, problem } from "elysia";
import { deferredJobs } from "@/api/modules/jobs";
import { createJobDrainer } from "@/api/modules/jobs/drain";
import { jobService } from "@/api/modules/jobs/service";

afterEach(() => {
  drainSpy?.mockRestore();
});
let drainSpy: ReturnType<typeof spyOn<typeof jobService, "drain">> | undefined;

test("defer drains after the handler has committed, without delaying its response", async () => {
  let committed = false;
  const started = Promise.withResolvers<void>();
  const finish = Promise.withResolvers<void>();
  drainSpy = spyOn(jobService, "drain").mockImplementation(async () => {
    expect(committed).toBe(true);
    started.resolve();
    await finish.promise;
    return { failed: 0, processed: 1 };
  });
  const app = new Elysia()
    .use(deferredJobs)
    .post("/", { drainJobs: true }, async ({ status }) => {
      await Promise.resolve();
      committed = true;
      return status(201, { saved: true });
    });
  try {
    const response = await app.handle(
      new Request("http://localhost/", { method: "POST" })
    );
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ saved: true });
    await started.promise;
    expect(drainSpy).toHaveBeenCalledTimes(1);
  } finally {
    finish.resolve();
  }
});

test("rejected and unannotated routes do not drain jobs", async () => {
  drainSpy = spyOn(jobService, "drain").mockResolvedValue({
    failed: 0,
    processed: 0,
  });
  const app = new Elysia()
    .use(deferredJobs)
    .post("/rejected", { drainJobs: true }, () =>
      problem(403, { detail: "Refused" })
    )
    .get("/plain", () => "ok");
  expect(
    (
      await app.handle(
        new Request("http://localhost/rejected", { method: "POST" })
      )
    ).status
  ).toBe(403);
  await app.handle(new Request("http://localhost/plain"));
  await Bun.sleep(0);
  expect(drainSpy).not.toHaveBeenCalled();
});

test("bounded drains resume the remaining backlog on the next call", async () => {
  const queue = ["old", "new", "later"];
  const done: string[] = [];
  const service = createJobDrainer({
    maxJobs: 2,
    claim: () => Promise.resolve(queue.shift()),
    process: () => Promise.resolve(),
    complete: (job) => {
      done.push(job);
      return Promise.resolve();
    },
    fail: () => {
      throw new Error("Unexpected job failure");
    },
  });
  expect(await service.drain()).toEqual({ failed: 0, processed: 2 });
  expect(done).toEqual(["old", "new"]);
  expect(queue).toEqual(["later"]);
  expect(await service.drain()).toEqual({ failed: 0, processed: 1 });
  expect(done).toEqual(["old", "new", "later"]);
});

test("concurrent calls share one active drain", async () => {
  const finish = Promise.withResolvers<void>();
  let claims = 0;
  const service = createJobDrainer({
    maxJobs: 1,
    claim: () => {
      claims += 1;
      return Promise.resolve("job");
    },
    process: () => finish.promise,
    complete: () => Promise.resolve(),
    fail: () => Promise.resolve(),
  });
  const first = service.drain();
  const second = service.drain();
  expect(first).toBe(second);
  finish.resolve();
  expect(await first).toEqual({ failed: 0, processed: 1 });
  expect(claims).toBe(1);
});

test("an errored job can be retried on a later drain", async () => {
  const queue = ["email"];
  const processJob = mock(
    (): Promise<void> => Promise.reject(new Error("Provider unavailable"))
  );
  const retry: string[] = [];
  const service = createJobDrainer({
    claim: () => Promise.resolve(queue.shift()),
    process: processJob,
    complete: () => Promise.resolve(),
    fail: (job) => {
      retry.push(job);
      return Promise.resolve();
    },
  });
  expect(await service.drain()).toEqual({ failed: 1, processed: 0 });
  queue.push(...retry);
  processJob.mockResolvedValue(undefined);
  expect(await service.drain()).toEqual({ failed: 0, processed: 1 });
});

test("a provider timeout aborts its signal and leaves a recoverable failure", async () => {
  let signal: AbortSignal | undefined;
  let failure: unknown;
  const service = createJobDrainer({
    maxJobs: 1,
    timeoutMs: 10,
    claim: () => Promise.resolve("email"),
    process: (_, requestSignal) => {
      signal = requestSignal;
      return new Promise<void>(() => {
        // Simulate a provider that never settles, even after cancellation.
      });
    },
    complete: () => {
      throw new Error("Timed out job must not complete");
    },
    fail: (_, error) => {
      failure = error;
      return Promise.resolve();
    },
  });
  expect(await service.drain()).toEqual({ failed: 1, processed: 0 });
  expect(signal?.aborted).toBe(true);
  expect(failure).toBeInstanceOf(Error);
});

test("an exhausted time budget claims no work", async () => {
  let claims = 0;
  const service = createJobDrainer({
    budgetMs: 0,
    claim: () => {
      claims += 1;
      return Promise.resolve(undefined);
    },
    process: () => Promise.resolve(),
    complete: () => Promise.resolve(),
    fail: () => Promise.resolve(),
  });
  expect(await service.drain()).toEqual({ failed: 0, processed: 0 });
  expect(claims).toBe(0);
});
