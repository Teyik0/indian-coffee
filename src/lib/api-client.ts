import { treaty } from "@elysia/eden";
import { createIsomorphicFn } from "@teyik0/furin";
import { type Api, apiPlugin } from "@/api";

export const getApi = createIsomorphicFn()
  .server(() => treaty(apiPlugin))
  .client(() =>
    treaty<Api>(window.location.origin, {
      fetch: { cache: "no-store", credentials: "include" },
    })
  );

export const api = getApi();

interface ApiError {
  status?: number;
  value?: unknown;
}

export interface ApiResult<T> {
  data: T | null;
  error: ApiError | null;
}

export class ApiClientError extends Error {
  override readonly name = "ApiClientError";
  readonly status: number;
  readonly value?: unknown;

  constructor(input: {
    message: string;
    status: number;
    value?: unknown;
    cause?: unknown;
  }) {
    super(input.message, { cause: input.cause });
    this.status = input.status;
    this.value = input.value;
  }
}

export async function apiRequest<T>(
  request: (signal?: AbortSignal) => Promise<ApiResult<T>>,
  signal?: AbortSignal
): Promise<T> {
  let result: ApiResult<T>;
  try {
    result = await request(signal);
  } catch (cause) {
    // biome-ignore lint/style/useErrorCause: ApiClientError forwards this cause to Error.
    throw new ApiClientError({
      cause,
      message: "La requête API n’a pas pu être exécutée.",
      status: 502,
    });
  }
  if (result.error) {
    throw new ApiClientError({
      message: apiErrorMessage(result.error, "La requête a échoué."),
      status: result.error.status ?? 500,
      value: result.error.value,
    });
  }
  if (result.data === null) {
    throw new ApiClientError({ message: "Réponse API vide.", status: 502 });
  }
  return result.data;
}

export function apiClientErrorResponse(error: ApiClientError): Response {
  if (error.value instanceof Response) {
    return error.value;
  }
  return new Response(error.message, { status: error.status });
}

export async function runLoader<T>(loader: () => Promise<T>): Promise<T> {
  try {
    return await loader();
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw apiClientErrorResponse(error);
    }
    throw error;
  }
}

/** Code métier renvoyé par `errorPlugin`. */
export function apiErrorCode(error: unknown) {
  if (error && typeof error === "object" && "value" in error) {
    const { value } = error;
    if (
      value &&
      typeof value === "object" &&
      "code" in value &&
      typeof value.code === "string"
    ) {
      return value.code;
    }
  }
  return null;
}

export function apiErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "value" in error) {
    const { value } = error;
    if (
      value &&
      typeof value === "object" &&
      "message" in value &&
      typeof value.message === "string"
    ) {
      return value.message;
    }
  }
  return fallback;
}
