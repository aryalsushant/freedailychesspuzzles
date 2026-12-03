import { expect, test, type Page } from "@playwright/test";
import { mockSupabase } from "./mock-supabase";

// Email links land on /auth/confirm with a token hash. The verify call is mocked.

const unmocked: string[] = [];
const ID = "00000000-0000-4000-8000-000000000001";
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const user = { id: ID, aud: "authenticated", role: "authenticated", is_anonymous: false, email: "me@example.com", email_confirmed_at: new Date().toISOString(), app_metadata: {}, user_metadata: {} };
const exp = () => Math.floor(Date.now() / 1000) + 3600;
const session = () => ({
  access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: ID, role: "authenticated", aud: "authenticated", exp: exp(), is_anonymous: false })}.sig`,
  token_type: "bearer", expires_in: 3600, expires_at: exp(), refresh_token: "mock-refresh", user,
});

async function setup(page: Page) {
  unmocked.length = 0;
  await mockSupabase(page, unmocked, { run: "none" });
  const verified: { type?: string; token_hash?: string }[] = [];
  // registered after the mock, so these win
  await page.route("**/auth/v1/verify**", (route) => {
    const body = route.request().postDataJSON() as { type?: string; token_hash?: string };
    verified.push(body);
    if (body.token_hash === "used")
      return route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ code: "otp_expired", msg: "Email link is invalid or has expired" }) });
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(session()) });
  });
  await page.route("**/auth/v1/user**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(user) }));
  return verified;
}

test.afterEach(() => {
  expect(unmocked, "requests that reached the live database").toEqual([]);
});

test("a sign-up link verifies the token and opens the account page", async ({ page }) => {
  const verified = await setup(page);
  await page.goto("/auth/confirm?token_hash=abc123&type=email_change");
  await expect(page).toHaveURL(/\/account$/);
  expect(verified[0]).toMatchObject({ token_hash: "abc123", type: "email_change" });
});

test("a password reset link opens the new password form", async ({ page }) => {
  await setup(page);
  await page.goto("/auth/confirm?token_hash=abc123&type=recovery");
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("heading", { name: "Choose a new password" })).toBeVisible();
});

test("a used or broken link says so", async ({ page }) => {
  const verified = await setup(page);
  await page.goto("/auth/confirm?token_hash=used&type=magiclink");
  await expect(page.getByRole("heading", { name: "Link expired" })).toBeVisible();
  await page.goto("/auth/confirm?type=nonsense");
  await expect(page.getByRole("heading", { name: "Link expired" })).toBeVisible();
  expect(verified).toHaveLength(1);
});
