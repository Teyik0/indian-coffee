import { useId, useMemo, useState } from "react";
import { cn } from "../../../lib/utils";

/** The day of a time, its name and its hour, in the time zone of the place. */
const formatsOf = (timeZone: string) => ({
  dayName: new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    timeZone,
    weekday: "long",
  }),
  hour: new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }),
  keyOf: new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone,
    year: "numeric",
  }),
});

/** The times Rechop offers, one day at a time: the site never computes one. */
export function PickupTimes({
  at,
  disabled,
  onPick,
  timeZone,
  times,
}: {
  at: Date | undefined;
  disabled: boolean;
  onPick: (time: Date) => void;
  timeZone: string;
  times: Date[];
}) {
  const name = useId();
  const { dayName, hour, keyOf } = useMemo(
    () => formatsOf(timeZone),
    [timeZone]
  );
  const days = Map.groupBy(times, (time) => keyOf.format(time));
  const keys = [...days.keys()];
  const [shown, setShown] = useState<string>();
  const today = keyOf.format(new Date());
  const tomorrow = keyOf.format(new Date(Date.now() + 86_400_000));
  const picked = at && keyOf.format(at);
  const day = [shown, picked, keys[0]].find(
    (key) => key !== undefined && days.has(key)
  );

  const labelOf = (key: string) => {
    const first = days.get(key)?.[0];
    const named = first ? dayName.format(first) : key;
    if (key === today) {
      return { long: `Aujourd’hui, ${named}`, short: "Aujourd’hui" };
    }
    if (key === tomorrow) {
      return { long: `Demain, ${named}`, short: "Demain" };
    }
    return { long: named, short: named.split(" ").slice(0, 2).join(" ") };
  };

  return (
    <fieldset className="flex flex-col gap-4" disabled={disabled}>
      <legend className="mb-3 text-lg font-semibold">Heure de retrait</legend>
      {keys.length > 1 ? (
        <fieldset className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <legend className="sr-only">Jour du retrait</legend>
          {keys.map((key) => {
            const label = labelOf(key);
            return (
              <button
                aria-label={label.long}
                aria-pressed={key === day}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-2 text-sm capitalize transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  key === day
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:bg-muted"
                )}
                key={key}
                onClick={() => setShown(key)}
                type="button"
              >
                {label.short}
              </button>
            );
          })}
        </fieldset>
      ) : null}
      {day ? (
        <div className="flex flex-col gap-2">
          <p
            className="text-sm text-muted-foreground first-letter:uppercase"
            id={`${name}-day`}
          >
            {labelOf(day).long}
          </p>
          <div
            aria-labelledby={`${name}-day`}
            className="grid grid-cols-3 gap-2 sm:grid-cols-5"
            role="radiogroup"
          >
            {(days.get(day) ?? []).map((time) => {
              const checked = at?.getTime() === time.getTime();
              return (
                <label
                  className={cn(
                    "flex cursor-pointer items-center justify-center rounded-lg border bg-card py-2.5 numeric text-sm transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed",
                    checked
                      ? "border-primary bg-secondary font-semibold"
                      : "hover:bg-muted"
                  )}
                  key={time.getTime()}
                >
                  <input
                    checked={checked}
                    className="sr-only"
                    name={name}
                    onChange={() => onPick(time)}
                    type="radio"
                    value={time.toISOString()}
                  />
                  {hour.format(time)}
                </label>
              );
            })}
          </div>
        </div>
      ) : null}
    </fieldset>
  );
}
