// Optional after npm test: node --test tests/browser-audit.mjs. Use existing Playwright Core and Chromium via
// PLAYWRIGHT_CORE_PATH and CHROMIUM_PATH. No downloads or live network access.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { test } from "node:test";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE_PATH || "playwright-core");
const origin = "http://localhost";
const timeline = "/career/timeline/";

test("filtered first paint, map keyboard access and article readability", async (t) => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const context = await browser.newContext({ baseURL: origin });
  let releaseScripts;
  const gate = new Promise((resolveGate) => { releaseScripts = resolveGate; });
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (route.request().resourceType() === "script") await gate;
    const path = resolve("dist/client", "." + url.pathname, url.pathname.endsWith("/") ? "index.html" : "");
    await route.fulfill({ path });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));

  // Hold external scripts until the static page can be inspected.
  await page.goto(timeline + "?role=Producer&state=FL", { waitUntil: "commit" });
  await page.getByText("Applying timeline filters…").waitFor();
  const rows = page.locator(".timeline-row");
  await rows.first().waitFor({ state: "attached" });
  assert.equal(await rows.first().isVisible(), false);
  assert.equal(await page.getByText(/Showing .* event credits/).isVisible(), false);
  releaseScripts();
  await rows.first().waitFor();
  assert.equal(await rows.count(), 114);
  assert.match(await page.locator('[aria-live="polite"]').innerText(), /Showing 114 of 355/);
  assert.ok((await rows.allInnerTexts()).every((text) => text.includes("Producer") && text.includes(", FL")));

  // Capture the link without touching the system clipboard.
  await page.evaluate(() => {
    navigator.clipboard.writeText = async (url) => { window.copiedLink = url; };
  });
  await page.getByRole("button", { name: "Copy filtered link" }).click();
  const copied = await page.evaluate(() => window.copiedLink);
  assert.equal(copied, page.url());
  await page.getByRole("button", { name: "Clear all" }).click();
  await page.waitForFunction(() => !location.search && document.querySelectorAll(".timeline-row").length === 355);
  await page.goto(copied);
  await rows.first().waitFor();
  assert.equal(await rows.count(), 114);

  await page.goto(timeline + "?query=does-not-exist&year=2026");
  await page.getByText("No events match this combination.").waitFor();
  await page.getByRole("button", { name: "Reset the filters" }).click();
  await rows.first().waitFor();
  assert.equal(await rows.count(), 355);

  const toggle = page.getByRole("button", { name: /States reached/i });
  await toggle.press("Enter");
  const select = page.getByRole("combobox", { name: "Explore states and DC" });
  await select.waitFor();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  assert.ok(await select.evaluate((el) => el === document.activeElement));
  const labels = await select.locator("option").allTextContents();
  assert.equal(new Set(labels.slice(1)).size, 51);
  assert.ok(labels.includes("Florida (FL) — worked"));
  assert.ok(labels.some((label) => label.includes("(DC)")));
  assert.equal(labels.filter((label) => label.endsWith("— worked")).length, 25);
  await page.keyboard.type("fl");
  assert.equal(await select.inputValue(), "FL");
  for (const label of labels.slice(1)) {
    await select.selectOption({ label });
    assert.equal(await select.evaluate((el) => el.selectedOptions[0].text), label);
    const state = page.locator(`svg path[aria-label="${label}"]`);
    assert.equal(await page.locator('svg path[aria-hidden="true"]').getAttribute("d"), await state.getAttribute("d"));
  }
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.id), "timeline-filter-query");
  await toggle.press("Escape");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");

  for (const width of [390, 1024]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/chronicles/behind-the-bar-at-f1-las-vegas/");
    const size = (selector) => page.locator(selector).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    assert.ok(await size("article section p") >= 16);
    assert.ok(await size("article > div:first-child") >= 14);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  assert.deepEqual(errors, []);
});
