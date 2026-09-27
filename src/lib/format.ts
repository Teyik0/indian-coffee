/**
 * Formatage partagé par les deux applications. Chaque écran construisait son
 * propre `Intl.DateTimeFormat`, avec des fuseaux et des styles divergents.
 */

const PARIS = "Europe/Paris";

const dateTimeFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
  minute: "2-digit",
  month: "2-digit",
  timeZone: PARIS,
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  hourCycle: "h23",
  minute: "2-digit",
  timeZone: PARIS,
});

const dayFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  timeZone: PARIS,
  weekday: "short",
});

const longDayFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  timeZone: PARIS,
  weekday: "long",
  year: "numeric",
});

function parts(value: Date | string) {
  return Object.fromEntries(
    dateTimeFormatter
      .formatToParts(new Date(value))
      .map((part) => [part.type, part.value])
  );
}

export function formatDateTime(value: Date | string) {
  const p = parts(value);
  return `${p.day}/${p.month}/${p.year} · ${p.hour}:${p.minute}`;
}

export function formatTime(value: Date | string) {
  return timeFormatter.format(new Date(value)).replace(":", "h");
}

export function formatDay(value: Date | string) {
  return dayFormatter.format(new Date(value));
}

export function formatLongDay(value: Date | string) {
  return longDayFormatter.format(new Date(value));
}

export function toIsoDay(value: string | Date) {
  return (value instanceof Date ? value.toISOString() : String(value)).slice(
    0,
    10
  );
}

export function formatIsoDay(day: string | Date) {
  return longDayFormatter.format(new Date(`${toIsoDay(day)}T12:00:00Z`));
}

const relativeFormatter = new Intl.RelativeTimeFormat("fr-FR", {
  numeric: "auto",
});

export function formatRelative(value: Date | string, now = new Date()) {
  const diffMs = new Date(value).getTime() - now.getTime();
  const diffMinutes = Math.round(diffMs / 60_000);
  if (Math.abs(diffMinutes) < 60) {
    return relativeFormatter.format(diffMinutes, "minute");
  }
  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) {
    return relativeFormatter.format(diffHours, "hour");
  }
  return relativeFormatter.format(Math.round(diffHours / 24), "day");
}

const priceFormatter = new Intl.NumberFormat("fr-FR", {
  currency: "EUR",
  style: "currency",
});

export function formatPriceCents(priceCents: number) {
  return priceFormatter.format(priceCents / 100);
}

export function formatPriceRange(prices: number[]) {
  if (prices.length === 0) {
    return "—";
  }
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max
    ? formatPriceCents(min)
    : `${formatPriceCents(min)} – ${formatPriceCents(max)}`;
}

export const RESERVATION_STATUS_LABELS = {
  CANCELLED: "Annulée",
  CONFIRMED: "Confirmée",
  DECLINED: "Refusée",
  PENDING: "À confirmer",
} as const;

export const MENU_STATUS_LABELS = {
  AVAILABLE: "Disponible",
  HIDDEN: "Masqué",
  UNAVAILABLE: "Indisponible",
} as const;

export const SPICE_LABELS = {
  HOT: "Épicé",
  MEDIUM: "Relevé",
  MILD: "Doux",
} as const;
