import "@teyik0/furin/server-only";
import type { RechopAdmin } from "@rechop/sdk/admin";
import type { FurinPageGuard } from "@teyik0/furin";
import type { Result } from "./catalog";
import { refusalOf } from "./catalog";
import { SIGN_IN_PAGE, sessionOf, signInAddress } from "./session";

const UNAUTHORIZED = 401;
const SEE_OTHER = 303;

/** Runs before every page of the back-office, and before its loaders. */
export const guard: FurinPageGuard = async ({ redirect, request, set }) => {
  set.headers["x-frame-options"] = "DENY";
  set.headers["x-robots-tag"] = "noindex";
  if (new URL(request.url).pathname === SIGN_IN_PAGE) {
    return;
  }
  const session = await sessionOf(request);
  if (session.state === "signed-out") {
    return redirect(signInAddress(), SEE_OTHER);
  }
  if (session.state === "open" && session.cookie) {
    set.headers["set-cookie"] = session.cookie;
  }
};

/** What a page reads in Rechop, or the sentence that says why it could not. */
export async function load<Value>(
  {
    redirect,
    request,
  }: Pick<Parameters<FurinPageGuard>[0], "redirect" | "request">,
  call: (rechop: RechopAdmin) => Promise<Result<Value>>
): Promise<{ failed: null; value: Value } | { failed: string; value: null }> {
  const session = await sessionOf(request);
  if (session.state === "signed-out") {
    throw redirect(signInAddress(), SEE_OTHER);
  }
  if (session.state === "unavailable") {
    return { failed: session.message, value: null };
  }
  const { data, error } = await call(session.rechop);
  if (!error) {
    return { failed: null, value: data };
  }
  if (error.status === UNAUTHORIZED) {
    throw redirect(signInAddress("SIGN_IN_ENDED"), SEE_OTHER);
  }
  return { failed: refusalOf(error).messages.join(" "), value: null };
}
