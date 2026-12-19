import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({
    baseURL: "http://localhost:4381",
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(15000);
  page.on("pageerror", console.error);
  await page.goto("/");
  await page.screenshot({ path: "/tmp/since-home.png" }).catch(console.error);
  const urls = await page
    .locator(".tile")
    .evaluateAll((els) => els.map((e) => e.href));
  assert.equal(urls.length, 9);
  for (const url of urls) {
    await page.goto(url);
    await page.waitForSelector("astro-island:not([ssr])");
    await page.getByText("サンプル", { exact: true }).click();
    await page.getByText("実行", { exact: true }).click();
    await page.waitForFunction(
      () => document.querySelector("[role=status]")?.textContent === "完了",
    );
    assert(await page.locator("textarea").last().inputValue());
    await page.getByText("クリア", { exact: true }).click();
    assert.equal(await page.locator("textarea").last().inputValue(), "");
    console.log(url, await page.evaluate(() => document.body.scrollWidth));
  }
  await page.goto("/blog/gallery-demo/");
  await page.getByLabel("次の画像").click();
  await page.getByText("2 / 2", { exact: true }).waitFor();
  await page.goto("/blog/search/?q=ブログ");
  await page.locator("#result a").first().waitFor();
  console.log(await page.locator("#result").innerText());
} finally {
  await browser.close();
}
