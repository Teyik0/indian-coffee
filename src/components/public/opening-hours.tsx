"use client";

import { useNow } from "@/hooks/use-now";
import {
  formatOpenState,
  formatPeriod,
  formatRanges,
  localNow,
  openState,
  weekLines,
} from "@/lib/opening-hours";
import type { Place } from "@/lib/rechop";
import { cn } from "@/lib/utils";

const SHOWN_EXCEPTIONS = 3;
const NO_BREAK_SPACE = "\u00A0";

/** Computed in the browser: the page itself is cached. */
export function OpenStatus({
  className,
  place,
}: {
  className?: string;
  place: Place;
}) {
  const now = useNow();
  const state = now && openState(place, now);
  const text = state ? formatOpenState(state) : NO_BREAK_SPACE;
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        aria-hidden
        className={cn(
          "size-2 shrink-0 rounded-full",
          state?.open ? "bg-leaf" : "bg-current opacity-50"
        )}
      />
      {text}
    </span>
  );
}

export function WeekHours({
  className,
  place: { exceptions, hours },
  todayClassName,
}: {
  className?: string;
  place: Place;
  todayClassName: string;
}) {
  const now = useNow();
  const today = now && localNow(hours.timeZone, now);
  const coming = exceptions
    .filter(({ endsOn }) => !today || today.date <= endsOn)
    .slice(0, SHOWN_EXCEPTIONS);
  return (
    <>
      <dl className={cn("flex flex-col gap-1.5", className)}>
        {weekLines(hours.week).map(({ days, label, ranges }) => (
          <div
            className={cn(
              "flex items-baseline justify-between gap-4",
              today && days.includes(today.weekday) && todayClassName
            )}
            key={label}
          >
            <dt>{label}</dt>
            <dd className="numeric text-right">{ranges}</dd>
          </div>
        ))}
      </dl>
      {coming.length > 0 ? (
        <ul className={cn("mt-3 flex flex-col gap-1.5", className)}>
          {coming.map(({ endsOn, id, label, ranges, startsOn }) => (
            <li key={id}>
              <strong>{formatPeriod({ endsOn, startsOn })}</strong> :{" "}
              {formatRanges(ranges).toLocaleLowerCase("fr-FR")}
              {label ? ` (${label})` : null}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
