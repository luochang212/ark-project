import { preview } from "vite";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: process.env.CI ? undefined : "chrome" });
try {
  await Promise.all(
    [1280, 390, 900].map(async (width) => {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        offline: true,
      });
      page.setDefaultTimeout(8000);
      page.on("pageerror", console.error);
      await page.goto(new URL("../dist/index.html", import.meta.url).href);
      await page.screenshot({ path: "/tmp/ark" + width + ".png" });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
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
      assert.equal(await page.locator(".stats h2").first().innerText(), "2100 kcal");
      await page.locator("nav button").first().click();
      await page.locator(".search input").fill("");
      await page.evaluate(() => window.scrollTo(0, 1900));
      const box = await page.locator("aside").boundingBox();
      assert(box.y >= 0 && box.y < 30);
      await page.getByRole("button", { name: /居家用品/ }).click();
      await page.locator(".line").filter({ hasText: "指甲剪" }).first().waitFor();
      await page.getByLabel("更多清单操作").click();
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByText("导出 CSV").click(),
      ]);
      console.log(width, download.suggestedFilename());
    }),
  );
  const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(server.resolvedUrls.local[0] + "#home");
    await page.getByText("离线就绪").waitFor();
    await page.getByLabel("加入首周鲜食").check();
    await page.context().setOffline(true);
    await page.reload();
    await page.getByText("卷心菜", { exact: false }).first().waitFor();
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByText("下载备份").click(),
    ]);
    await page.getByLabel("加入首周鲜食").uncheck();
    page.once("dialog", (dialog) => dialog.accept());
    await page.locator("input[type=file]").setInputFiles(await file.path());
    await page.getByText("已恢复备份").waitFor();
    assert(await page.getByLabel("加入首周鲜食").isChecked());
    console.log("Offline reload and backup round trip passed");
  } finally {
    await server.close();
  }
} finally {
  await browser.close();
}
