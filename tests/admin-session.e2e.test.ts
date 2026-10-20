import { afterAll, beforeAll, expect, setDefaultTimeout, test } from "bun:test";
import { eq, or } from "drizzle-orm";
import { db } from "@/api/lib/db";
import { createAdminAccount } from "@/api/modules/users/service";
import { auth } from "@/api/plugins/better-auth.plugin";
import { user } from "@/db/schema/auth";
import { menuCategories } from "@/db/schema/menu";

const TEST_EMAIL = "e2e-session@indiancoffee.test";
const TEST_PASSWORD = "e2e-Session-Password-123456";
const SECOND_ADMIN_EMAIL = "e2e-editor@indiancoffee.test";
const SECOND_ADMIN_PASSWORD = "e2e-Editor-Password-123456";
const CUSTOMER_EMAIL = "e2e-customer@indiancoffee.test";
const CUSTOMER_PASSWORD = "e2e-Customer-Password-123456";
const MANAGED_EMAIL = "e2e-managed@indiancoffee.test";
const MANAGED_PASSWORD = "e2e-Managed-Password-123456";

setDefaultTimeout(120_000);

const port = 33_000 + Math.floor(Math.random() * 1000);
const baseUrl = `http://127.0.0.1:${port}`;
let server: Bun.Subprocess<"ignore", "pipe", "pipe">;
let adminCookieHeader: string | undefined;

async function ensureBackOfficeUser(email: string, password: string) {
  const [existing] = await db.select().from(user).where(eq(user.email, email));
  if (!existing) {
    await createAdminAccount({ email, name: "E2E Session", password });
  }
}

async function createCustomerUser() {
  const created = await auth.api.createUser({
    body: {
      data: { emailVerified: true },
      email: CUSTOMER_EMAIL,
      name: "E2E Customer",
      password: CUSTOMER_PASSWORD,
    },
  });
  return created.user.id;
}

async function fetchWhenReady(path: string, init?: RequestInit) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 600; attempt += 1) {
    try {
      return await fetch(`${baseUrl}${path}`, init);
    } catch (error) {
      lastError = error;
      await Bun.sleep(100);
    }
  }
  throw lastError;
}

beforeAll(async () => {
  await db
    .delete(user)
    .where(
      or(
        eq(user.email, TEST_EMAIL),
        eq(user.email, SECOND_ADMIN_EMAIL),
        eq(user.email, CUSTOMER_EMAIL),
        eq(user.email, MANAGED_EMAIL)
      )
    );
  await Promise.all([
    ensureBackOfficeUser(TEST_EMAIL, TEST_PASSWORD),
    ensureBackOfficeUser(SECOND_ADMIN_EMAIL, SECOND_ADMIN_PASSWORD),
    createCustomerUser(),
  ]);
  const runtimeEnv = { ...process.env };
  runtimeEnv.NODE_ENV = "development";
  runtimeEnv.APP_URL = baseUrl;
  runtimeEnv.PORT = String(port);
  server = Bun.spawn([process.execPath, "--hot", "src/server.ts"], {
    cwd: process.cwd(),
    env: runtimeEnv,
    stderr: "pipe",
    stdout: "pipe",
  });

  const health = await fetchWhenReady("/api/health");
  if (health.status !== 200) {
    const stderr = await new Response(server.stderr).text();
    throw new Error(
      `Server not ready (status ${health.status}). Logs:\n${stderr}`
    );
  }
  expect(health.status).toBe(200);
}, 120_000);

afterAll(async () => {
  server?.kill();
  await server?.exited;
  await db
    .delete(user)
    .where(
      or(
        eq(user.email, TEST_EMAIL),
        eq(user.email, SECOND_ADMIN_EMAIL),
        eq(user.email, CUSTOMER_EMAIL),
        eq(user.email, MANAGED_EMAIL)
      )
    );
});

test("a session cannot be retrieved before signing in", async () => {
  const anonymous = await fetchWhenReady("/api/auth/get-session");
  expect(anonymous.status).toBe(200);
  expect(await anonymous.text()).toBe("null");
});

test("signing in issues a session cookie and the session is retrievable", async () => {
  const signIn = await fetchWhenReady("/api/auth/sign-in/email", {
    body: JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
    headers: { "Content-Type": "application/json", Origin: baseUrl },
    method: "POST",
  });
  expect(signIn.status).toBe(200);

  const cookies = signIn.headers.getSetCookie();
  const sessionCookie = cookies.find((value) =>
    value.startsWith("better-auth.session_token=")
  );
  expect(sessionCookie).toBeDefined();

  const cookieHeader = cookies.map((value) => value.split(";")[0]).join("; ");
  adminCookieHeader = cookieHeader;

  const session = await fetchWhenReady("/api/auth/get-session", {
    headers: { Cookie: cookieHeader },
  });
  expect(session.status).toBe(200);
  const payload = (await session.json()) as {
    user?: { email?: string; role?: string };
  } | null;
  expect(payload?.user?.email).toBe(TEST_EMAIL);
  expect(payload?.user?.role).toBe("admin");
});

test("the session cookie unlocks the protected admin surface", async () => {
  const cookieHeader = await signInCookie();

  const anonymousHtml = await fetchWhenReady("/admin", {
    headers: { accept: "text/html" },
    redirect: "manual",
  });
  expect(anonymousHtml.status).toBe(302);
  expect(anonymousHtml.headers.get("location")?.endsWith("/admin/login")).toBe(
    true
  );

  const anonymousNavigation = await fetchWhenReady(
    "/admin/content?_furin=data",
    { redirect: "manual" }
  );
  expect(anonymousNavigation.status).toBe(200);
  const anonymousNavigationData = await anonymousNavigation.text();
  expect(anonymousNavigationData).toContain('"__furinRedirect"');
  expect(anonymousNavigationData).toContain('"/login"');

  const loginNavigation = await fetchWhenReady("/admin/login?_furin=data");
  expect(loginNavigation.status).toBe(200);

  const loginPage = await fetchWhenReady("/admin/login", {
    headers: { accept: "text/html" },
  });
  expect(loginPage.status).toBe(200);
  const loginLogo = await fetchWhenReady("/public/indian-coffee-logo.webp");
  expect(loginLogo.status).toBe(200);
  expect(loginLogo.headers.get("content-type")).toContain("image/webp");

  const authedHtml = await fetchWhenReady("/admin", {
    headers: { accept: "text/html", Cookie: cookieHeader },
    redirect: "manual",
  });
  expect(authedHtml.status).toBe(200);
  const dashboardHtml = await authedHtml.text();
  expect(dashboardHtml).toContain("Vue d’ensemble");
  expect(dashboardHtml).toContain("Réservations aujourd’hui");

  const anonymousApi = await fetchWhenReady("/api/admin/menu");
  expect(anonymousApi.status).toBe(401);
  const authedApi = await fetchWhenReady("/api/admin/menu", {
    headers: { Cookie: cookieHeader },
  });
  expect(authedApi.status).toBe(200);
  const categories = (await authedApi.json()) as Array<{
    sections: Array<{ items: Array<{ id: string; name: string }> }>;
  }>;
  const [firstItem] = categories
    .flatMap((category) => category.sections)
    .flatMap((section) => section.items);
  expect(firstItem).toBeDefined();
  if (firstItem) {
    const itemResponse = await fetchWhenReady(
      `/api/admin/menu/items/${firstItem.id}`,
      { headers: { Cookie: cookieHeader } }
    );
    expect(itemResponse.status).toBe(200);
    const detail = (await itemResponse.json()) as {
      item: { id: string; name: string };
    };
    expect(detail.item).toMatchObject(firstItem);
  }

  const missingItemId = crypto.randomUUID();
  const anonymousItem = await fetchWhenReady(
    `/api/admin/menu/items/${missingItemId}`
  );
  expect(anonymousItem.status).toBe(401);
  const missingItem = await fetchWhenReady(
    `/api/admin/menu/items/${missingItemId}`,
    { headers: { Cookie: cookieHeader } }
  );
  expect(missingItem.status).toBe(404);
});

test("live query invalidations refresh ISR pages without manual tags", async () => {
  const cookie = await signInCookie();
  const slug = `invalidation-${crypto.randomUUID()}`;
  try {
    const menu = await fetchWhenReady("/menu");
    expect(menu.status).toBe(200);
    await menu.text();
    const created = await fetchWhenReady("/api/admin/menu/categories", {
      method: "POST",
      headers: {
        Cookie: cookie,
        "Content-Type": "application/json",
        "Idempotency-Key": slug,
      },
      body: JSON.stringify({
        name: "Test invalidation",
        description: "",
        slug,
        isVisible: false,
      }),
    });
    expect(created.status).toBe(200);
    expect(created.headers.get("x-furin-revalidate")?.split(",")).toContain(
      "/menu"
    );
  } finally {
    await db.delete(menuCategories).where(eq(menuCategories.slug, slug));
  }
});

test("multipart uploads reach media validation without a replay key", async () => {
  const cookie = await signInCookie();
  const body = new FormData();
  body.set("alt", "Image de test trop volumineuse");
  body.set(
    "file",
    new File([new Uint8Array(15 * 1024 * 1024 + 1)], "oversized.webp", {
      type: "image/webp",
    })
  );
  const response = await fetchWhenReady("/api/admin/media", {
    method: "POST",
    headers: { Cookie: cookie },
    body,
  });
  expect(response.status).toBe(422);
  expect(await response.json()).toMatchObject({ code: "IMAGE_TOO_LARGE" });
});

test.skipIf(process.env.ADMIN_WEBVIEW_TESTS !== "1")(
  "the dashboard hydrates and its theme toggle remains interactive",
  async () => {
    const cookie = await signInCookie();
    const errors: string[] = [];
    const view = new Bun.WebView({
      backend: { type: "chrome", url: false },
      console: (level, ...args) => {
        if (level === "error") {
          errors.push(JSON.stringify(args));
        }
      },
    });
    try {
      await view.navigate("about:blank");
      await view.cdp("Network.setCookies", {
        cookies: cookie.split("; ").map((entry) => {
          const separator = entry.indexOf("=");
          return {
            name: entry.slice(0, separator),
            url: baseUrl,
            value: entry.slice(separator + 1),
          };
        }),
      });
      await view.navigate(`${baseUrl}/admin/`);
      await view.evaluate(`new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          clearInterval(interval);
          reject(new Error(document.body.innerText));
        }, 10000);
        const interval = setInterval(() => {
          document.querySelector('[aria-label="Passer en thème sombre"]')?.click();
          if (document.documentElement.classList.contains("dark")) {
            clearInterval(interval);
            clearTimeout(timeout);
            resolve(true);
          }
        }, 100);
      })`);
      expect(await view.evaluate<string>("document.body.innerText")).toContain(
        "Réservations aujourd’hui"
      );
      const shellStayedVisible =
        await view.evaluate<boolean>(`new Promise((resolve, reject) => {
        let hidden = false;
        const observer = new MutationObserver(() => {
          hidden ||= !document.querySelector('.admin-sidebar') ||
            document.body.innerText.includes('Chargement de l’administration…');
        });
        observer.observe(document.body, { childList: true, subtree: true });
        document.querySelector('a[href="/admin/hours"]')?.click();
        const timeout = setTimeout(() => {
          observer.disconnect();
          clearInterval(interval);
          reject(new Error(document.body.innerText));
        }, 10000);
        const interval = setInterval(() => {
          if (location.pathname === '/admin/hours' &&
            document.querySelector('.admin-main h1')?.textContent === 'Horaires') {
            observer.disconnect();
            clearInterval(interval);
            clearTimeout(timeout);
            resolve(!hidden);
          }
        }, 50);
      })`);
      expect(shellStayedVisible).toBe(true);
      expect(errors).toEqual([]);
    } finally {
      view.close();
    }
  }
);

test("another admin reaches account management", async () => {
  const cookieHeader = await signInCookie(
    SECOND_ADMIN_EMAIL,
    SECOND_ADMIN_PASSWORD
  );

  const dashboard = await fetchWhenReady("/admin", {
    headers: { accept: "text/html", Cookie: cookieHeader },
    redirect: "manual",
  });
  expect(dashboard.status).toBe(200);

  const menu = await fetchWhenReady("/api/admin/menu", {
    headers: { Cookie: cookieHeader },
  });
  expect(menu.status).toBe(200);

  const users = await fetchWhenReady("/api/admin/users", {
    headers: { Cookie: cookieHeader },
  });
  expect(users.status).toBe(200);

  const usersPage = await fetchWhenReady("/admin/users", {
    headers: { accept: "text/html", Cookie: cookieHeader },
    redirect: "manual",
  });
  expect(usersPage.status).toBe(200);
});

test("an account without admin access returns to the login page", async () => {
  const [customer] = await db
    .select({ role: user.role })
    .from(user)
    .where(eq(user.email, CUSTOMER_EMAIL));
  expect(customer?.role).toBe("user");

  const cookieHeader = await signInCookie(CUSTOMER_EMAIL, CUSTOMER_PASSWORD);
  const dashboard = await fetchWhenReady("/admin", {
    headers: { accept: "text/html", Cookie: cookieHeader },
    redirect: "manual",
  });
  expect(dashboard.status).toBe(302);
  expect(dashboard.headers.get("location")?.endsWith("/admin/login")).toBe(
    true
  );

  const menu = await fetchWhenReady("/api/admin/menu", {
    headers: { Cookie: cookieHeader },
  });
  expect(menu.status).toBe(403);

  const customerNavigation = await fetchWhenReady(
    "/admin/content?_furin=data",
    { headers: { Cookie: cookieHeader }, redirect: "manual" }
  );
  expect(customerNavigation.status).toBe(200);
  const customerNavigationData = await customerNavigation.text();
  expect(customerNavigationData).toContain('"__furinRedirect"');
  expect(customerNavigationData).toContain('"/login"');

  const forbidden = await fetchWhenReady("/admin/forbidden?_furin=data");
  expect(forbidden.status).toBe(200);
});

test("the admin plugin manages account access and suspension", async () => {
  const cookieHeader = await signInCookie();
  const headers = {
    "Content-Type": "application/json",
    Cookie: cookieHeader,
    Origin: baseUrl,
  };
  const created = await fetchWhenReady("/api/admin/users", {
    body: JSON.stringify({
      email: MANAGED_EMAIL,
      name: "E2E Managed",
      password: MANAGED_PASSWORD,
    }),
    headers,
    method: "POST",
  });
  expect(created.status).toBe(200);
  const account = (await created.json()) as { id: string; isAdmin: boolean };
  expect(account.isAdmin).toBe(true);

  const demoted = await fetchWhenReady(`/api/admin/users/${account.id}/admin`, {
    body: JSON.stringify({ isAdmin: false }),
    headers,
    method: "PATCH",
  });
  expect(demoted.status).toBe(200);
  const accountCookie = await signInCookie(MANAGED_EMAIL, MANAGED_PASSWORD);
  const denied = await fetchWhenReady("/api/admin/menu", {
    headers: { Cookie: accountCookie },
  });
  expect(denied.status).toBe(403);

  const promoted = await fetchWhenReady(
    `/api/admin/users/${account.id}/admin`,
    {
      body: JSON.stringify({ isAdmin: true }),
      headers,
      method: "PATCH",
    }
  );
  expect(promoted.status).toBe(200);
  const banned = await fetchWhenReady(`/api/admin/users/${account.id}/ban`, {
    body: JSON.stringify({ banned: true }),
    headers,
    method: "PATCH",
  });
  expect(banned.status).toBe(200);
  const bannedSignIn = await fetchWhenReady("/api/auth/sign-in/email", {
    body: JSON.stringify({ email: MANAGED_EMAIL, password: MANAGED_PASSWORD }),
    headers: { "Content-Type": "application/json", Origin: baseUrl },
    method: "POST",
  });
  expect(bannedSignIn.status).toBe(403);

  const unbanned = await fetchWhenReady(`/api/admin/users/${account.id}/ban`, {
    body: JSON.stringify({ banned: false }),
    headers,
    method: "PATCH",
  });
  expect(unbanned.status).toBe(200);
  const removed = await fetchWhenReady(`/api/admin/users/${account.id}`, {
    headers,
    method: "DELETE",
  });
  expect(removed.status).toBe(200);
});

test("signing out invalidates the session", async () => {
  const cookieHeader = await signInCookie();

  const signOut = await fetchWhenReady("/api/auth/sign-out", {
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
      Origin: baseUrl,
    },
    method: "POST",
  });
  expect(signOut.status).toBe(200);

  const afterSignOut = await fetchWhenReady("/api/auth/get-session", {
    headers: { Cookie: cookieHeader },
  });
  expect(afterSignOut.status).toBe(200);
  expect(await afterSignOut.text()).toBe("null");
});

async function signInCookie(email = TEST_EMAIL, password = TEST_PASSWORD) {
  if (email === TEST_EMAIL && adminCookieHeader) {
    return adminCookieHeader;
  }
  const signIn = await fetchWhenReady("/api/auth/sign-in/email", {
    body: JSON.stringify({ email, password }),
    headers: { "Content-Type": "application/json", Origin: baseUrl },
    method: "POST",
  });
  expect(signIn.status).toBe(200);
  return signIn.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
}
