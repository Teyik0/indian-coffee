import "@teyik0/furin/server-only";
import type {
  RechopAdmin,
  RechopSignIn,
  SignInAnswer,
  StartedSignIn,
  Tokens,
} from "@rechop/sdk/admin";
import { createRechopAdmin, messageOf, rechopSignIn } from "@rechop/sdk/admin";
import { backOffice, env } from "../../lib/env";
import { seal, unseal } from "./seal";

/** Where a visitor who is not signed in is sent. */
export const SIGN_IN_PAGE = "/admin/connexion";
const STARTED = "ic_sign_in";
const SESSION = "ic_session";
const TEN_MINUTES = 600;
const THIRTY_DAYS = 2_592_000;
/** Refreshed only when it is about to end: an old refresh token ends every session. */
const NEARLY_ENDED_MS = 60_000;

export type Session =
  | { cookie: string | null; rechop: RechopAdmin; state: "open" }
  | { state: "signed-out" }
  /** Rechop could not answer: the member stays signed in. */
  | { message: string; state: "unavailable" };

const api = backOffice?.RECHOP_ADMIN_API_URL
  ? { apiUrl: backOffice.RECHOP_ADMIN_API_URL }
  : {};
const key = Buffer.from(backOffice?.SESSION_KEY ?? "", "base64");
const secure = env.SITE_URL.startsWith("https:") ? " Secure;" : "";

const signIn: RechopSignIn | null =
  backOffice &&
  rechopSignIn({
    ...api,
    clientId: backOffice.RECHOP_CLIENT_ID,
    clientSecret: backOffice.RECHOP_CLIENT_SECRET,
    redirectUri: `${env.SITE_URL}/admin/callback`,
    scopes: ["catalog:write", "gallery:write", "hours:write"],
  });

export const isConnected = signIn !== null;

const cookie = (name: string, value: string, seconds: number) =>
  `${name}=${value}; Path=/admin; Max-Age=${seconds}; HttpOnly;${secure} SameSite=Lax`;

function kept<Value>(request: Request, name: string): Value | null {
  const found = (request.headers.get("cookie") ?? "")
    .split("; ")
    .find((entry) => entry.startsWith(`${name}=`));
  return found ? unseal<Value>(key, name, found.slice(name.length + 1)) : null;
}

const sessionCookie = (tokens: Tokens) =>
  cookie(SESSION, seal(key, SESSION, tokens), THIRTY_DAYS);

function leaveFor(location: string, ...cookies: string[]) {
  const headers = new Headers({ "cache-control": "no-store", location });
  for (const value of cookies) {
    headers.append("set-cookie", value);
  }
  return new Response(null, { headers, status: 303 });
}

/** The sign-in page, saying why the visitor is back there. */
export const signInAddress = (reason?: string) =>
  reason ? `${SIGN_IN_PAGE}?motif=${reason}` : SIGN_IN_PAGE;

export async function startSignIn(): Promise<Response> {
  if (!signIn) {
    return leaveFor(SIGN_IN_PAGE);
  }
  const started = await signIn.start();
  return leaveFor(
    started.url,
    cookie(STARTED, seal(key, STARTED, started), TEN_MINUTES)
  );
}

export async function finishSignIn(request: Request): Promise<Response> {
  if (!signIn) {
    return leaveFor(SIGN_IN_PAGE);
  }
  const started = kept<StartedSignIn>(request, STARTED);
  const { data, error } = await signIn.finish({
    state: started?.state,
    url: request.url,
    verifier: started?.verifier,
  });
  const forget = cookie(STARTED, "", 0);
  return data
    ? leaveFor("/admin", sessionCookie(data), forget)
    : leaveFor(signInAddress(error.code), forget);
}

/** Closes the back-office in this browser. The member stays signed in to Rechop. */
export const signOut = () => leaveFor(SIGN_IN_PAGE, cookie(SESSION, "", 0));

const opened = (tokens: Tokens, renewed: boolean): Session => ({
  cookie: renewed ? sessionCookie(tokens) : null,
  rechop: createRechopAdmin({ ...api, accessToken: tokens.accessToken }),
  state: "open",
});

async function readSession(request: Request): Promise<Session> {
  const tokens = signIn && kept<Tokens>(request, SESSION);
  if (!tokens) {
    return { state: "signed-out" };
  }
  if (tokens.expiresAt > Date.now() + NEARLY_ENDED_MS) {
    return opened(tokens, false);
  }
  const { data, error }: SignInAnswer<Tokens> = await signIn.refresh(
    tokens.refreshToken
  );
  if (data) {
    return opened(data, true);
  }
  return error.code === "SIGN_IN_ENDED"
    ? { state: "signed-out" }
    : { message: messageOf(error, "fr"), state: "unavailable" };
}

const sessions = new WeakMap<Request, Promise<Session>>();

/** The session of a request, read once: the guard and the loaders share it. */
export function sessionOf(request: Request): Promise<Session> {
  const known = sessions.get(request);
  if (known) {
    return known;
  }
  const session = readSession(request);
  sessions.set(request, session);
  return session;
}

/** A write must come from this site: `SameSite` alone does not say so. */
export const isOurs = (request: Request) =>
  request.headers.get("origin") === new URL(env.SITE_URL).origin;
