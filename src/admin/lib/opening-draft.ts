import type { Range, Week, Weekday } from "../../lib/opening-hours";
import { WEEKDAYS } from "../../lib/opening-hours";
import type { Problems } from "./draft";
import type { Exception } from "./model";
import type { NewException } from "./schemas";

/** What the member typed on the hours, before it is checked. */

export interface TypedRange {
  closes: string;
  key: string;
  opens: string;
}

export interface TypedDay {
  /** Kept while the day is closed: opening it again brings them back. */
  ranges: TypedRange[];
  shut: boolean;
}

export type TypedWeek = Record<Weekday, TypedDay>;

export interface TypedException {
  endsOn: string;
  label: string;
  ranges: TypedRange[];
  shut: boolean;
  startsOn: string;
}

const TIME = /^(?<hours>\d{1,2})\s*[h:.]?\s*(?<minutes>\d{2})?$/iu;
const MIDNIGHT = "24:00";
const LAST_HOUR = 23;
const LAST_MINUTE = 59;

/** « 11:30 » for « 11h30 », « 1130 » or « 11 h 30 ». Null when it is no time. */
export function parseTime(typed: string): string | null {
  const text = typed.trim().toLowerCase();
  if (["24", "24h", "2400", "24h00", "minuit", MIDNIGHT].includes(text)) {
    return MIDNIGHT;
  }
  const { hours = "", minutes = "00" } = TIME.exec(text)?.groups ?? {};
  return hours && Number(hours) <= LAST_HOUR && Number(minutes) <= LAST_MINUTE
    ? `${hours.padStart(2, "0")}:${minutes}`
    : null;
}

export const typedRanges = (ranges: Range[]): TypedRange[] =>
  ranges.map((range) => ({ ...range, key: range.opens }));

export const typedWeek = (week: Week): TypedWeek => {
  const day = (name: Weekday): TypedDay => ({
    ranges: typedRanges(week[name]),
    shut: week[name].length === 0,
  });
  return {
    fri: day("fri"),
    mon: day("mon"),
    sat: day("sat"),
    sun: day("sun"),
    thu: day("thu"),
    tue: day("tue"),
    wed: day("wed"),
  };
};

type Checked<Value> =
  | { problem: null; value: Value }
  | { problem: string; value: null };

const wrong = (problem: string) => ({ problem, value: null });

/** The times a day is open, in order, or what to correct in them. */
export function rangesOf({
  ranges,
  shut,
}: Pick<TypedDay, "ranges" | "shut">): Checked<Range[]> {
  if (shut) {
    return { problem: null, value: [] };
  }
  if (ranges.length === 0) {
    return wrong("Ajoutez un créneau, ou fermez ce jour.");
  }
  const read: Range[] = [];
  for (const typed of ranges) {
    const opens = parseTime(typed.opens);
    const closes = parseTime(typed.closes);
    if (!(opens && closes) || opens === MIDNIGHT) {
      return wrong("Des heures comme 11:30, et 24:00 pour minuit.");
    }
    // Closing at 00:00 can only mean the end of the day.
    read.push({ closes: closes === "00:00" ? MIDNIGHT : closes, opens });
  }
  if (read.some(({ closes, opens }) => closes <= opens)) {
    return wrong(
      "La fermeture vient après l’ouverture. Après minuit, ajoutez un créneau le lendemain."
    );
  }
  const value = read.toSorted((a, b) => a.opens.localeCompare(b.opens));
  return value.some(
    ({ opens }, index) => index > 0 && opens <= (value[index - 1]?.closes ?? "")
  )
    ? wrong(
        "Deux créneaux se touchent : laissez une pause, ou n’en faites qu’un."
      )
    : { problem: null, value };
}

/** The whole week, or a sentence for each day to correct. */
export function weekOf(
  typed: TypedWeek
): { problems: null; week: Week } | { problems: Problems } {
  const problems: Problems = {};
  const week: Week = {
    fri: [],
    mon: [],
    sat: [],
    sun: [],
    thu: [],
    tue: [],
    wed: [],
  };
  for (const day of WEEKDAYS) {
    const { problem, value } = rangesOf(typed[day]);
    if (problem === null) {
      week[day] = value;
    } else {
      problems[day] = problem;
    }
  }
  return Object.keys(problems).length > 0
    ? { problems }
    : { problems: null, week };
}

export const typedException = (exception?: Exception): TypedException => ({
  endsOn: exception?.endsOn ?? "",
  label: exception?.label ?? "",
  ranges: typedRanges(exception?.ranges ?? []),
  shut: !exception?.ranges.length,
  startsOn: exception?.startsOn ?? "",
});

/** Rechop refuses a reason that is only a date: the dates already show. */
const ONLY_A_DATE = /^\d{1,4}[/\s-]\d{1,2}[/\s-]\d{2,4}$/u;

/** A closure or its special hours, or what to correct before it is saved. */
export function exceptionOf(
  typed: TypedException
): { exception: NewException; problems: null } | { problems: Problems } {
  const { endsOn, startsOn } = typed;
  const label = typed.label.trim();
  const ranges = rangesOf(typed);
  const problems: Problems = {
    ...(!startsOn && { startsOn: "Choisissez le premier jour." }),
    ...(!endsOn && { endsOn: "Choisissez le dernier jour." }),
    ...(startsOn &&
      endsOn &&
      endsOn < startsOn && {
        endsOn: "Le dernier jour est avant le premier.",
      }),
    ...(ONLY_A_DATE.test(label) && {
      label: "Un motif en mots : les dates s’affichent déjà.",
    }),
    ...(ranges.problem !== null && { ranges: ranges.problem }),
  };
  return ranges.problem !== null || Object.keys(problems).length > 0
    ? { problems }
    : {
        exception: {
          endsOn,
          label: label || null,
          ranges: ranges.value,
          startsOn,
        },
        problems: null,
      };
}

const clock = (ranges: Range[]) =>
  ranges.map(({ closes, opens }) => `${opens} – ${closes}`).join(", ");

export const exceptionHours = ({ ranges }: Pick<Exception, "ranges">) =>
  ranges.length === 0 ? "Fermé" : `Ouvert ${clock(ranges)}`;

/** « Ouvert aujourd’hui de 11:00 à 14:30, puis de 18:30 à 22:30. » */
export const todayText = (ranges: Range[]) =>
  ranges.length === 0
    ? "Fermé aujourd’hui."
    : `Ouvert aujourd’hui ${ranges
        .map(({ closes, opens }) => `de ${opens} à ${closes}`)
        .join(", puis ")}.`;

const FIRST_OF_MONTH = /^1 /u;
const inWords = (day: string, withYear: boolean) =>
  new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
    ...(withYear && { year: "numeric" }),
  })
    .format(new Date(`${day}T00:00:00Z`))
    .replace(FIRST_OF_MONTH, "1er ");

/** « Du 3 août au 16 août 2027 », or « Le 31 décembre 2027 ». */
export const periodText = ({
  endsOn,
  startsOn,
}: Pick<Exception, "endsOn" | "startsOn">) =>
  startsOn === endsOn
    ? `Le ${inWords(startsOn, true)}`
    : `Du ${inWords(startsOn, startsOn.slice(0, 4) !== endsOn.slice(0, 4))} au ${inWords(endsOn, true)}`;
