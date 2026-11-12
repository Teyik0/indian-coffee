interface DrainResult {
  failed: number;
  processed: number;
}

interface JobDrainerOptions<Job> {
  budgetMs?: number;
  claim: () => Promise<Job | undefined>;
  complete: (job: Job) => Promise<void>;
  fail: (job: Job, error: unknown) => Promise<void>;
  maxJobs?: number;
  process: (job: Job, signal: AbortSignal) => Promise<void>;
  timeoutMs?: number;
}

export function createJobDrainer<Job>(options: JobDrainerOptions<Job>) {
  let active: Promise<DrainResult> | undefined;

  async function processWithTimeout(job: Job) {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort(new Error("Outbox job timed out"));
    }, options.timeoutMs ?? 10_000);
    try {
      await Promise.race([
        options.process(job, controller.signal),
        new Promise<never>((_, reject) => {
          controller.signal.addEventListener(
            "abort",
            () => reject(controller.signal.reason),
            { once: true }
          );
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  async function run(): Promise<DrainResult> {
    const deadline = performance.now() + (options.budgetMs ?? 20_000);
    const result = { failed: 0, processed: 0 };
    for (
      let index = 0;
      index < (options.maxJobs ?? 10) && performance.now() < deadline;
      index += 1
    ) {
      // Claim only the next job: interruption must not lease an entire batch.
      const job = await options.claim();
      if (job === undefined) {
        break;
      }
      try {
        await processWithTimeout(job);
        await options.complete(job);
        result.processed += 1;
      } catch (error) {
        await options.fail(job, error);
        result.failed += 1;
      }
    }
    return result;
  }

  return {
    drain(): Promise<DrainResult> {
      active ??= run().finally(() => {
        active = undefined;
      });
      return active;
    },
  };
}
