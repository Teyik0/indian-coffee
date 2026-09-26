export class AuthClientError extends Error {
  override readonly name = "AuthClientError";
  readonly status: number;

  constructor(input: { status: number; cause?: unknown }) {
    super("Authentification impossible.", { cause: input.cause });
    this.status = input.status;
  }
}

async function postAuth<T>(path: string, body?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${path}`, {
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "include",
      headers:
        body === undefined ? undefined : { "content-type": "application/json" },
      method: "POST",
    });
  } catch (cause) {
    // biome-ignore lint/style/useErrorCause: AuthClientError forwards this cause to Error.
    throw new AuthClientError({ cause, status: 0 });
  }
  if (!response.ok) {
    throw new AuthClientError({ status: response.status });
  }
  try {
    return (await response.json()) as T;
  } catch (cause) {
    // biome-ignore lint/style/useErrorCause: AuthClientError forwards this cause to Error.
    throw new AuthClientError({ cause, status: response.status });
  }
}

export const authClient = {
  signIn: {
    email: (input: { email: string; password: string }) =>
      postAuth<unknown>("sign-in/email", input),
    social: async (input: { provider: "google" }) => {
      const result = await postAuth<{ url?: string }>("sign-in/social", {
        callbackURL: "/admin",
        provider: input.provider,
      });
      if (result.url) {
        window.location.assign(result.url);
      }
      return result;
    },
  },
  signOut: () => postAuth("sign-out"),
};
