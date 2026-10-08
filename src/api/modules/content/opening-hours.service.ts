import { asc, eq, gte, inArray } from "drizzle-orm";
import { problem } from "elysia";
import { type DatabaseTransaction, db } from "@/api/lib/db";
import {
  addDays,
  formatFrenchTime,
  isoWeekday,
  minutesToTime,
  parisDayKey,
  parisMinutesOfDay,
  timeToMinutes,
  weekdayName,
} from "@/api/lib/paris-time";
import { openingHours, siteSettings, specialHours } from "@/db/schema/content";

export interface ServiceRange {
  closesAt: number;
  label: string | null;
  opensAt: number;
}

export interface ResolvedDay {
  day?: string;
  dayName: string;

  exception: { label: string | null } | null;
  isClosed: boolean;
  isoDay: number;
  ranges: ServiceRange[];
}

export type WeeklyHoursInput = Array<{
  dayOfWeek: number;
  isClosed: boolean;
  ranges: Array<{ opensAt: string; closesAt: string; label?: string | null }>;
}>;

export const initialWeeklyHours = [
  { closesAt: "22:30", dayOfWeek: 1, isClosed: false, opensAt: "11:00" },
  { closesAt: "22:30", dayOfWeek: 2, isClosed: false, opensAt: "11:00" },
  { closesAt: "22:30", dayOfWeek: 3, isClosed: false, opensAt: "11:00" },
  { closesAt: "22:30", dayOfWeek: 4, isClosed: false, opensAt: "11:00" },
  { closesAt: "23:00", dayOfWeek: 5, isClosed: false, opensAt: "11:00" },
  { closesAt: "23:00", dayOfWeek: 6, isClosed: false, opensAt: "11:00" },
  { closesAt: "22:30", dayOfWeek: 7, isClosed: false, opensAt: "12:00" },
] as const;

function rangesEqual(left: ServiceRange[], right: ServiceRange[]) {
  if (left.length !== right.length) {
    return false;
  }
  return left.every(
    (range, index) =>
      range.opensAt === right[index]?.opensAt &&
      range.closesAt === right[index]?.closesAt
  );
}

function formatRanges(ranges: ServiceRange[]) {
  return ranges
    .map(
      (range) =>
        `${formatFrenchTime(range.opensAt)} — ${formatFrenchTime(range.closesAt)}`
    )
    .join(" · ");
}

export function groupWeekForDisplay(week: ResolvedDay[]) {
  const groups: Array<{
    day: string;
    value: string;
    isoDays: number[];
    isClosed: boolean;
    ranges: ServiceRange[];
  }> = [];

  for (const entry of week) {
    const value = entry.isClosed ? "Fermé" : formatRanges(entry.ranges);
    const last = groups.at(-1);
    const continues =
      last !== undefined &&
      last.isClosed === entry.isClosed &&
      rangesEqual(last.ranges, entry.ranges) &&
      last.isoDays.at(-1) === entry.isoDay - 1;

    if (continues && last) {
      last.isoDays.push(entry.isoDay);
      last.day = `${weekdayName(last.isoDays[0] as number)} — ${entry.dayName}`;
      continue;
    }
    groups.push({
      day: entry.dayName,
      isClosed: entry.isClosed,
      isoDays: [entry.isoDay],
      ranges: entry.ranges,
      value,
    });
  }

  return groups.map(({ day, value, isoDays }) => ({ day, isoDays, value }));
}

function buildWeek(rows: (typeof openingHours.$inferSelect)[]): ResolvedDay[] {
  return Array.from({ length: 7 }, (_, index) => {
    const isoDay = index + 1;
    const dayRows = rows
      .filter((row) => row.dayOfWeek === isoDay)
      .sort((left, right) => left.sortOrder - right.sortOrder);
    const ranges = dayRows.flatMap((row) =>
      !row.isClosed && row.opensAt && row.closesAt
        ? [
            {
              closesAt: timeToMinutes(row.closesAt),
              label: row.label,
              opensAt: timeToMinutes(row.opensAt),
            },
          ]
        : []
    );
    return {
      dayName: weekdayName(isoDay),
      exception: null,

      isClosed: ranges.length === 0,
      isoDay,
      ranges,
    };
  });
}

function exceptionsCompatibilityError(
  week: WeeklyHoursInput,
  exceptions: (typeof specialHours.$inferSelect)[]
) {
  for (const exception of exceptions) {
    const weeklyDay = week[isoWeekday(exception.day) - 1];
    if (exception.kind === "OPENING" && !weeklyDay?.isClosed) {
      return problem(422, {
        code: "EXCEPTION_CONFLICT",
        detail: `Supprimez d’abord l’ouverture exceptionnelle du ${exception.day} : ce jour ne sera plus fermé.`,
      });
    }
    if (exception.kind === "MODIFIED" && weeklyDay?.isClosed) {
      return problem(422, {
        code: "EXCEPTION_CONFLICT",
        detail: `Supprimez d’abord les horaires modifiés du ${exception.day} : ce jour sera fermé.`,
      });
    }
  }
}

export function applyException(
  base: ResolvedDay,
  exception: typeof specialHours.$inferSelect
): ResolvedDay {
  if (exception.kind === "CLOSED") {
    return {
      ...base,
      exception: { label: exception.label },
      isClosed: true,
      ranges: [],
    };
  }
  return {
    ...base,
    exception: { label: exception.label },
    isClosed: false,
    ranges: exception.ranges.map((range) => ({
      closesAt: timeToMinutes(range.closesAt),
      label: exception.label,
      opensAt: timeToMinutes(range.opensAt),
    })),
  };
}

export const openingHoursService = {
  async deleteException(tx: DatabaseTransaction, id: string) {
    const [row] = await tx
      .delete(specialHours)
      .where(eq(specialHours.id, id))
      .returning({ id: specialHours.id });
    return row ?? null;
  },

  async getOpenState(now = new Date(), weekPromise?: Promise<ResolvedDay[]>) {
    const today = parisDayKey(now);
    const [currentDay, nextDay] = await this.resolveDays(
      [today, addDays(today, 1)],
      weekPromise
    );
    if (!currentDay) {
      throw problem(500, {
        code: "OPENING_HOURS_UNAVAILABLE",
        detail: "Les horaires sont momentanément indisponibles.",
      });
    }
    const minutes = parisMinutesOfDay(now);
    const todayClosesAt = currentDay.ranges.length
      ? formatFrenchTime(
          Math.max(...currentDay.ranges.map((range) => range.closesAt))
        )
      : null;
    const activeRange = currentDay.ranges.find(
      (range) => minutes >= range.opensAt && minutes < range.closesAt
    );
    if (activeRange) {
      return {
        closesAt: formatFrenchTime(activeRange.closesAt),
        exception: currentDay.exception ?? null,
        isOpen: true as const,
        nextOpensAt: null,
        nextOpensDay: null,
        todayClosesAt,
      };
    }

    const laterToday = currentDay.ranges.find(
      (range) => range.opensAt > minutes
    );
    if (laterToday) {
      return {
        closesAt: null,
        exception: currentDay.exception ?? null,
        isOpen: false as const,
        nextOpensAt: formatFrenchTime(laterToday.opensAt),
        nextOpensDay: "aujourd’hui",
        todayClosesAt,
      };
    }

    const tomorrowRange = nextDay?.ranges[0];
    return {
      closesAt: null,
      exception: currentDay?.exception ?? null,
      isOpen: false as const,
      nextOpensAt: tomorrowRange
        ? formatFrenchTime(tomorrowRange.opensAt)
        : null,
      nextOpensDay: tomorrowRange ? "demain" : null,
      todayClosesAt,
    };
  },

  async getReservationSettings(tx?: DatabaseTransaction) {
    const [row] = await (tx ?? db)
      .select({
        bookingHorizonDays: siteSettings.bookingHorizonDays,
        lastServiceMinutes: siteSettings.lastServiceMinutes,
        leadTimeMinutes: siteSettings.leadTimeMinutes,
        maxCoversPerSlot: siteSettings.maxCoversPerSlot,
        maxPartySize: siteSettings.maxPartySize,
        slotMinutes: siteSettings.slotMinutes,
      })
      .from(siteSettings)
      .where(eq(siteSettings.id, "default"))
      .limit(1);
    return (
      row ?? {
        bookingHorizonDays: 90,
        lastServiceMinutes: 30,
        leadTimeMinutes: 60,
        maxCoversPerSlot: 40,
        maxPartySize: 20,
        slotMinutes: 30,
      }
    );
  },

  async getSlots(day: string, tx?: DatabaseTransaction) {
    const [resolved, settings] = await Promise.all([
      this.resolveDay(day, tx),
      this.getReservationSettings(tx),
    ]);
    if (!resolved || resolved.isClosed) {
      return { day, isClosed: true, resolved, settings, slots: [] as string[] };
    }
    const slots: string[] = [];
    for (const range of resolved.ranges) {
      const lastStart = range.closesAt - settings.lastServiceMinutes;
      for (
        let minute = range.opensAt;
        minute <= lastStart;
        minute += settings.slotMinutes
      ) {
        slots.push(minutesToTime(minute));
      }
    }
    return { day, isClosed: false, resolved, settings, slots };
  },

  getUpcomingExceptions(fromDay = parisDayKey(new Date())) {
    return db
      .select()
      .from(specialHours)
      .where(gte(specialHours.day, fromDay))
      .orderBy(asc(specialHours.day));
  },

  async getWeek(tx?: DatabaseTransaction): Promise<ResolvedDay[]> {
    const rows = await (tx ?? db)
      .select()
      .from(openingHours)
      .orderBy(asc(openingHours.dayOfWeek), asc(openingHours.sortOrder));
    return buildWeek(rows);
  },

  async replaceWeek(tx: DatabaseTransaction, input: WeeklyHoursInput) {
    const upcoming = await tx
      .select()
      .from(specialHours)
      .where(gte(specialHours.day, parisDayKey(new Date())));
    const incompatibility = exceptionsCompatibilityError(input, upcoming);
    if (incompatibility) {
      return incompatibility;
    }
    await tx.delete(openingHours);
    const rows: (typeof openingHours.$inferInsert)[] = [];
    for (const entry of input) {
      if (entry.isClosed || entry.ranges.length === 0) {
        rows.push({
          closesAt: null,
          dayOfWeek: entry.dayOfWeek,
          isClosed: true,
          label: null,
          opensAt: null,
          sortOrder: 0,
        });
        continue;
      }
      for (const [index, range] of entry.ranges.entries()) {
        rows.push({
          closesAt: range.closesAt,
          dayOfWeek: entry.dayOfWeek,
          isClosed: false,
          label: range.label ?? null,
          opensAt: range.opensAt,
          sortOrder: index,
        });
      }
    }
    if (rows.length > 0) {
      await tx.insert(openingHours).values(rows);
    }
    const refreshed = await tx
      .select()
      .from(openingHours)
      .orderBy(asc(openingHours.dayOfWeek), asc(openingHours.sortOrder));
    return buildWeek(refreshed);
  },

  async resolveDay(day: string, tx?: DatabaseTransaction) {
    const [resolved] = await this.resolveDays([day], undefined, tx);
    return resolved ?? null;
  },

  async resolveDays(
    days: string[],
    weekPromise?: Promise<ResolvedDay[]>,
    tx?: DatabaseTransaction
  ): Promise<ResolvedDay[]> {
    if (days.length === 0) {
      return [];
    }
    const [week, exceptions] = await Promise.all([
      weekPromise ?? this.getWeek(tx),
      (tx ?? db)
        .select()
        .from(specialHours)
        .where(inArray(specialHours.day, days)),
    ]);
    const exceptionByDay = new Map(
      exceptions.map((entry) => [entry.day, entry])
    );
    return days.map((day) => {
      const base = week[isoWeekday(day) - 1];
      const resolved: ResolvedDay = base
        ? { ...base, day, ranges: [...base.ranges] }
        : {
            day,
            dayName: weekdayName(isoWeekday(day)),
            exception: null,
            isClosed: true,
            isoDay: isoWeekday(day),
            ranges: [],
          };
      const exception = exceptionByDay.get(day);
      return exception ? applyException(resolved, exception) : resolved;
    });
  },

  async upsertException(
    tx: DatabaseTransaction,
    input: {
      day: string;
      kind: "CLOSED" | "OPENING" | "MODIFIED";
      ranges: Array<{ opensAt: string; closesAt: string }>;
      label?: string | null;
    }
  ) {
    const week = await this.getWeek(tx);
    const normallyClosed = week[isoWeekday(input.day) - 1]?.isClosed ?? true;
    if (input.kind === "OPENING" && !normallyClosed) {
      return problem(422, {
        code: "INVALID_SPECIAL_HOURS",
        detail:
          "Une ouverture exceptionnelle exige un jour habituellement fermé.",
      });
    }
    if (input.kind === "MODIFIED" && normallyClosed) {
      return problem(422, {
        code: "INVALID_SPECIAL_HOURS",
        detail:
          "Choisissez une ouverture exceptionnelle pour un jour habituellement fermé.",
      });
    }
    const values = {
      day: input.day,
      kind: input.kind,
      label: input.label ?? null,
      ranges: input.ranges.map(({ opensAt, closesAt }) => ({
        opensAt,
        closesAt,
      })),
    };
    const [row] = await tx
      .insert(specialHours)
      .values(values)
      .onConflictDoUpdate({ set: values, target: specialHours.day })
      .returning();
    return row;
  },
};
