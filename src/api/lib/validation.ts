import * as v from "valibot";

export const Email = v.pipe(
  v.string(),
  v.email("Indiquez une adresse email valide.")
);
export const UrlString = v.pipe(
  v.string(),
  v.check((value) => URL.canParse(value), "Indiquez une URL valide.")
);
export const IsoDate = v.pipe(
  v.string(),
  v.regex(/^\d{4}-\d{2}-\d{2}$/),
  v.check((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  }, "Choisissez une date valide.")
);
export const Uuid = v.pipe(v.string(), v.uuid("Identifiant invalide."));
export const Version = v.pipe(v.number(), v.integer(), v.minValue(1));

export function boundedString(
  minimum: number,
  maximum: number,
  options?: { trim?: boolean; minimumMessage?: string }
) {
  const message = options?.minimumMessage ?? `Au moins ${minimum} caractères.`;
  return options?.trim
    ? v.pipe(
        v.string(),
        v.trim(),
        v.minLength(minimum, message),
        v.maxLength(maximum)
      )
    : v.pipe(v.string(), v.minLength(minimum, message), v.maxLength(maximum));
}

export function boundedInt(minimum: number, maximum: number) {
  return v.pipe(
    v.number(),
    v.integer(),
    v.minValue(minimum),
    v.maxValue(maximum)
  );
}

export function boundedNumberInput(
  minimum: number,
  maximum: number,
  messages?: { minimum?: string; maximum?: string }
) {
  return v.pipe(
    v.union([v.number(), v.pipe(v.string(), v.transform(Number))]),
    v.integer(),
    v.minValue(minimum, messages?.minimum),
    v.maxValue(maximum, messages?.maximum)
  );
}
