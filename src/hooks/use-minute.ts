import { useSyncExternalStore } from "react";

const MINUTE_MS = 60_000;

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 10_000);
  return () => clearInterval(timer);
}

const currentMinute = () => Math.floor(Date.now() / MINUTE_MS);
const unknown = () => null;

/** The current minute in the browser, null in the cached HTML. */
export function useMinute() {
  const minute = useSyncExternalStore<number | null>(
    subscribe,
    currentMinute,
    unknown
  );
  return minute === null ? null : new Date(minute * MINUTE_MS);
}
