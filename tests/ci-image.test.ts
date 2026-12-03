import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The e2e job runs in Playwright's image, which ships one browser build. If
// @playwright/test is upgraded without the image, every e2e run fails with
// "Executable doesn't exist", so catch the mismatch here instead.
describe("CI Playwright image", () => {
  it("matches the installed @playwright/test version", () => {
    const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
    const version: string = lock.packages["node_modules/@playwright/test"].version;
    const ci = readFileSync(".github/workflows/ci.yml", "utf8");
    expect(ci).toContain(`mcr.microsoft.com/playwright:v${version}-`);
  });
});
