import { useState, useTransition } from "react";
import type { Refusal } from "../lib/model";
import type { Reply } from "../lib/send";

/** Sends a change, and keeps why it was refused. */
export function useAction() {
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const [pending, startTransition] = useTransition();

  const run = <Value>(
    call: () => Promise<Reply<Value>>,
    done: (value: Value) => unknown
  ) =>
    startTransition(async () => {
      setRefusal(null);
      const reply = await call();
      if (reply.refusal) {
        setRefusal(reply.refusal);
      } else {
        await done(reply.value);
      }
    });

  return { forget: () => setRefusal(null), pending, refusal, run };
}
