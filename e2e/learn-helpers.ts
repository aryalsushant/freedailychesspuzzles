import { expect, test, type Page } from "@playwright/test";
import { mockSupabase, type MockOptions } from "./mock-supabase";

// Shared set-up for the Noob Mode specs: Supabase is mocked, sound is off, and
// any request that would have reached the live database fails the test.

let unmocked: string[] = [];
/** Every RPC call made since the last setup(), for tests that check what was saved. */
export let calls: NonNullable<MockOptions["calls"]> = [];

export async function setup(page: Page, opts: MockOptions & { local?: string[] } = {}) {
  unmocked = [];
  calls = [];
  const local = opts.local ?? [];
  await page.addInitScript((done) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.clear();
    localStorage.setItem("fdcp:muted", "1");
    if (done.length) {
      const at = new Date().toISOString();
      localStorage.setItem(
        "fdcp:learn:v1",
        JSON.stringify({ owner: null, account: false, done: Object.fromEntries(done.map((id) => [id, { stars: 3, at }])) }),
      );
    }
  }, local);
  await mockSupabase(page, unmocked, { run: "none", ...opts, calls });
}

/** Call once per spec file. */
export function failOnLiveRequests() {
  test.afterEach(() => {
    expect(unmocked, "requests that reached the live database").toEqual([]);
  });
}

/** Clicks the centre of a square on the (white-side-down) board. */
export async function tapSquare(page: Page, sq: string) {
  const board = page.getByRole("application", { name: "Chess board" });
  const box = (await board.boundingBox())!;
  const file = sq.charCodeAt(0) - 97;
  const rank = Number(sq[1]);
  await page.mouse.click(box.x + ((file + 0.5) * box.width) / 8, box.y + ((8 - rank + 0.5) * box.height) / 8);
}

export async function next(page: Page) {
  await page.getByRole("button", { name: /^(Continue|Finish)$/ }).click();
}
