import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const ctx = await browser.newContext({
    viewport: { width: 375, height: 812 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  const base = process.env.SIM_BASE || "http://localhost:4517";
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (!r.url().startsWith(base)) errors.push(r.url());
  });
  await page.goto(base + "/tools/simulators/");
  const urls = await page
    .locator(".tile")
    .evaluateAll((a) => a.map((x) => x.href));
  assert.equal(urls.length, 13);
  for (const url of urls) {
    await page.goto(url);
    await page.waitForSelector("astro-island:not([ssr]) .figure");
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    console.log(url, width, await page.locator(".figure").innerText());
    assert.equal(width, 375);
    assert.equal(await page.locator(".sim input:invalid").count(), 0);
  }
  await page.goto(base + "/tools/simulators/server/");
  await page.waitForSelector("astro-island:not([ssr])");
  const input = page.locator(".inputs input").first();
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await input.fill("42");
  await button("端末に保存");
  await button("初期値に戻す");
  await button("読込");
  assert.equal(await input.inputValue(), "42");
  await button("URLをコピー");
  const link = await page.evaluate(() => navigator.clipboard.readText());
  await page.goto(base + "/");
  await page.goto(link);
  await page.waitForFunction(
    () => document.querySelector(".inputs input")?.value === "42",
  );
  const dl = page.waitForEvent("download");
  await button("CSV保存");
  assert.equal((await dl).suggestedFilename(), "server.csv");
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({ path: "/tmp/sim-check.png" });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
