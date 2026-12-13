import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1280, 390, 900]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      offline: true,
    });
    page.setDefaultTimeout(2500);
    page.on("pageerror", console.error);
    await page.goto(new URL("./dist/index.html", import.meta.url).href);
    await page.screenshot({ path: "/tmp/ark" + width + ".png" });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.locator(".line button").first().click();
    await page.getByLabel("增加库存").click();
    await page.keyboard.press("Escape");
    await page.reload();
    await page.locator(".line button").first().click();
    assert.equal(await page.locator("dialog input").inputValue(), "1");
    await page.keyboard.press("Escape");
    await page.getByText("极热", { exact: true }).first().click();
    await page.locator(".search input").fill("牙刷");
    assert((await page.locator(".line").count()) > 0);
    await page.locator(".line input").first().check();
    await page.locator("nav button").nth(1).click();
    assert.equal(
      await page.locator(".stats h2").first().innerText(),
      "2100 kcal",
    );
    await page.locator("nav button").last().click();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.locator(".primary").click(),
    ]);
    console.log(width, download.suggestedFilename());
  }
} finally {
  await browser.close();
}
