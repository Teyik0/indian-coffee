import type { Place } from "./api";

export type Week = Place["hours"]["week"];
export type Range = Week["mon"][number];

export const WEEKDAYS = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
] as const satisfies (keyof Week)[];

export type Weekday = (typeof WEEKDAYS)[number];

export const DAY_NAMES: Record<Weekday, string> = {
  fri: "Vendredi",
  mon: "Lundi",
  sat: "Samedi",
  sun: "Dimanche",
  thu: "Jeudi",
  tue: "Mardi",
  wed: "Mercredi",
};

const DAY_MS = 86_400_000;
const LONGEST_SEARCH_DAYS = 366;

const midnight = (date: string) => new Date(`${date}T00:00:00Z`).getTime();

const addDays = (date: string, days: number) =>
  new Date(midnight(date) + days * DAY_MS).toISOString().slice(0, 10);

const weekdayOf = (date: string) =>
  WEEKDAYS[(new Date(midnight(date)).getUTCDay() + 6) % 7] ?? "mon";

export function localNow(timeZone: string, now: Date) {
  const local = new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone,
  }).format(now);
  const date = local.slice(0, 10);
  return { date, time: local.slice(11), weekday: weekdayOf(date) };
}

/** When the place is open that day: a closure comes before the week. */
export function rangesOn(
  {
    exceptions,
    hours,
  }: {
    exceptions: Pick<
      Place["exceptions"][number],
      "endsOn" | "ranges" | "startsOn"
    >[];
    hours: Pick<Place["hours"], "week">;
  },
  date: string
) {
  const exception = exceptions.find(
    ({ startsOn, endsOn }) => startsOn <= date && date <= endsOn
  );
  return exception?.ranges ?? hours.week[weekdayOf(date)];
}

/** Undefined when the place stays open all of the next day too. */
function closingTime(place: Place, date: string, closes: string) {
  if (closes !== "24:00") {
    return closes;
  }
  const night = rangesOn(place, addDays(date, 1)).find(
    ({ opens }) => opens === "00:00"
  );
  if (!night) {
    return closes;
  }
  return night.closes === "24:00" ? undefined : night.closes;
}

export function openState(place: Place, now: Date) {
  const { date, time } = localNow(place.hours.timeZone, now);
  const current = rangesOn(place, date).find(
    ({ opens, closes }) => opens <= time && time < closes
  );
  if (current) {
    return {
      closes: closingTime(place, date, current.closes),
      open: true as const,
    };
  }
  for (let ahead = 0; ahead <= LONGEST_SEARCH_DAYS; ahead += 1) {
    const on = addDays(date, ahead);
    const next = rangesOn(place, on).find(
      ({ opens }) => ahead > 0 || opens > time
    );
    if (next) {
      return { next: { ahead, at: next.opens, on }, open: false as const };
    }
  }
  return { next: undefined, open: false as const };
}

const formatTime = (time: string) =>
  time === "24:00" ? "minuit" : time.replace(":", "h");

const FIRST_OF_MONTH = /\b1 /u;

const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" })
    .format(midnight(date))
    .replace(FIRST_OF_MONTH, "1er ");

const DAY_AND_MONTH = { day: "numeric", month: "long" } as const;

export const formatRanges = (ranges: Range[]) =>
  ranges.length === 0
    ? "Fermé"
    : ranges
        .map(
          ({ opens, closes }) => `${formatTime(opens)} — ${formatTime(closes)}`
        )
        .join(" · ");

export function formatOpenState(state: ReturnType<typeof openState>) {
  if (state.open) {
    return state.closes
      ? `Ouvert, ferme à ${formatTime(state.closes)}`
      : "Ouvert";
  }
  if (!state.next) {
    return "Fermé";
  }
  const { ahead, at, on } = state.next;
  const day =
    ["aujourd’hui", "demain"][ahead] ??
    formatDate(on, { ...DAY_AND_MONTH, weekday: "long" });
  return `Fermé, ouvre ${day} à ${formatTime(at)}`;
}

export const formatPeriod = ({
  endsOn,
  startsOn,
}: Pick<Place["exceptions"][number], "endsOn" | "startsOn">) =>
  startsOn === endsOn
    ? `Le ${formatDate(startsOn, DAY_AND_MONTH)}`
    : `Du ${formatDate(startsOn, DAY_AND_MONTH)} au ${formatDate(endsOn, DAY_AND_MONTH)}`;

/** The week, with the consecutive days that share the same hours together. */
export function weekLines(week: Week) {
  const lines: { days: Weekday[]; ranges: string }[] = [];
  for (const day of WEEKDAYS) {
    const ranges = formatRanges(week[day]);
    const last = lines.at(-1);
    if (last?.ranges === ranges) {
      last.days.push(day);
    } else {
      lines.push({ days: [day], ranges });
    }
  }
  return lines.map(({ days, ranges }) => {
    const [from, to] = [days[0], days.at(-1)].map(
      (day) => DAY_NAMES[day as Weekday]
    );
    return { days, label: from === to ? from : `${from} — ${to}`, ranges };
  });
}
