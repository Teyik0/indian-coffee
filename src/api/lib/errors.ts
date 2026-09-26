import * as v from "valibot";

export const HttpErrorStatusSchema = v.picklist([
  400, 401, 403, 404, 409, 422, 429, 502,
]);
export type HttpErrorStatus = v.InferOutput<typeof HttpErrorStatusSchema>;

export const DomainErrorSchema = v.object({
  code: v.string(),
  fieldErrors: v.optional(v.record(v.string(), v.array(v.string()))),
  message: v.string(),
  status: HttpErrorStatusSchema,
});

/** Expected, client-visible failure returned by the API. */
export class DomainError extends Error {
  readonly _tag = "DomainError";
  readonly code: string;
  readonly status: HttpErrorStatus;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(
    code: string,
    message: string,
    status: HttpErrorStatus = 400,
    fieldErrors?: Record<string, string[]>,
    options?: ErrorOptions
  ) {
    const parsed = v.parse(DomainErrorSchema, {
      code,
      fieldErrors,
      message,
      status,
    });
    super(parsed.message, options);
    this.name = "DomainError";
    this.code = parsed.code;
    this.status = parsed.status;
    this.fieldErrors = parsed.fieldErrors;
  }
}

export function isDomainError(value: unknown): value is DomainError {
  return (
    value instanceof DomainError ||
    (typeof value === "object" &&
      value !== null &&
      "_tag" in value &&
      value._tag === "DomainError" &&
      v.safeParse(DomainErrorSchema, value).success)
  );
}
