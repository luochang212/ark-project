import { readFile } from "node:fs/promises";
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
      assert.equal(await page.getByText("采购进度").count(), 0);
      const shifts = await page.evaluate(async () => {
        const container = document.getElementById("root");
        const measure = () =>
          Array.from(
            container.querySelectorAll(
              ".scenes button,.settings,.settings .segment button,.toolbar,.labels,aside section:first-child button",
            ),
            (el) => {
              const { x, y, width: w, height } = el.getBoundingClientRect();
              return [x, y, w, height].join(",");
            },
          );
        const baseline = measure();
        const changed = [];
        for (const button of document.querySelectorAll(
          ".scenes button,.settings .segment button,aside section:first-child button",
        )) {
          button.click();
          // Measure after React has committed this activation.
          // eslint-disable-next-line no-await-in-loop
          await new Promise(requestAnimationFrame);
          if (measure().some((rect, k) => rect !== baseline[k])) changed.push(button.innerText);
        }
        document.querySelector(".scenes button").click();
        document.querySelectorAll(".settings .segment button")[1].click();
        document.querySelector("aside section button").click();
        return changed;
      });
      assert.deepEqual(shifts, []);
      const tier = (label) => page.getByRole("button", { name: label, exact: true }).click();
      await tier("基础");
      assert.equal(await page.getByLabel("牙线备齐").count(), 0);
      await tier("优渥");
      await page.getByLabel("充电阅读灯备齐").waitFor();
      await tier("标准");
      await page.getByLabel("牙线备齐").waitFor();
      assert.equal(await page.getByLabel("充电阅读灯备齐").count(), 0);
      await page.locator(".line button").first().click();
      await page.getByLabel("增加库存").click();
      await page.keyboard.press("Escape");
      await page.reload();
      await page.locator(".line button").first().click();
      assert.equal(await page.locator("dialog input").inputValue(), "1");
      await page.keyboard.press("Escape");
      const mark = page.locator(".line input").first();
      await mark.check();
      await page.getByRole("button", { name: "居家盘点", exact: true }).click();
      await page.getByLabel("加入首周鲜食").check();
      await page.getByRole("button", { name: "采购清单", exact: true }).click();
      await mark.uncheck();
      await page.locator(".line button").first().click();
      assert.equal(await page.locator("dialog input").inputValue(), "1");
      assert.equal(await page.locator("dialog tbody tr").count(), 5);
      await page.locator("dialog input").fill("");
      await page.locator("dialog input").press("Enter");
      assert.equal(await page.locator("dialog input").inputValue(), "1");
      await page.keyboard.press("Escape");
      await page.getByText("极热", { exact: true }).first().click();
      await page.locator(".search input").fill("牙刷");
      assert((await page.locator(".line").count()) > 0);
      assert.equal(
        await page.locator("aside section button small").first().innerText(),
        String(await page.locator(".line").count()),
      );
      await page.locator(".line input").first().check();
      await page.locator("nav button").nth(1).click();
      assert.equal(await page.locator(".stats h2").first().innerText(), "2100 kcal");
      await page.locator("nav button").first().click();
      assert.equal(await page.locator(".search input").inputValue(), "牙刷");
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
      assert.match(await readFile(await download.path(), "utf8"), /千卡\/人\/天/);
      console.log(width, download.suggestedFilename());
    }),
  );
  const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(server.resolvedUrls.local[0] + "#home");
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    assert.equal(await page.locator(".bar small, .bar .lucide-hard-drive").count(), 0);
    await page.getByLabel("加入首周鲜食").check();
    await page.getByRole("button", { name: "切换暗色" }).click();
    await page.context().setOffline(true);
    await page.reload();
    await page.getByRole("button", { name: /卷心菜/ }).waitFor();
    await page.getByRole("button", { name: "切换亮色" }).waitFor();
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByText("下载备份").click(),
    ]);
    await page.getByLabel("加入首周鲜食").uncheck();
    page.once("dialog", (dialog) => dialog.accept());
    const legacy = JSON.parse(await readFile(await file.path(), "utf8"));
    legacy.stock.rain = 2;
    await page.locator("input[type=file]").setInputFiles({
      name: "legacy.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(legacy)),
    });
    await page.getByText("已恢复备份").waitFor();
    assert(await page.getByLabel("加入首周鲜食").isChecked());
    await page.getByRole("button", { name: /换洗衣物与雨具.*缺 1/ }).waitFor();
    assert.equal(await page.getByText("折叠雨伞").count(), 0);
    const [restored] = await Promise.all([
      page.waitForEvent("download"),
      page.getByText("下载备份").click(),
    ]);
    assert.equal(JSON.parse(await readFile(await restored.path(), "utf8")).stock.rain, 2);
    const click = (name) => page.getByRole("button", { name, exact: true }).first().click();
    await click("采购清单");
    assert.equal(await page.getByLabel("天数", { exact: true }).inputValue(), "180");
    await page.locator(".line button").first().click();
    await page.getByText("每 100 g 营养成分").waitFor();
    await click("查看用餐日期");
    await page.getByLabel("用餐日期").waitFor();
    await click("调整食材");
    await click("只选小米");
    const limit = page.getByLabel("待购金额上限");
    async function checkLimit(input, expected) {
      await limit.fill(input);
      await limit.press("Enter");
      assert.equal(await limit.inputValue(), expected ? String(expected) : "");
      assert.equal(
        await page.evaluate(() => JSON.parse(localStorage.getItem("ark-v1")).p.limits[0]),
        expected,
      );
    }
    await checkLimit("1.15", 1.15);
    await checkLimit("1.005", 1.01);
    await checkLimit("0.145", 0.15);
    await checkLimit("1.449e-1", 0.14);
    await checkLimit("9.995", 10);
    await checkLimit("0.0049", 0);
    await click("锁定本组");
    await click("预览自动优化");
    await click("关闭预览");
    await click("每日餐单");
    await page.getByLabel("餐单日期").fill("180");
    await page.getByLabel("餐单日期").press("Enter");
    await page.getByText("第 180 天 · 全家食材消耗").waitFor();
    assert.equal(await page.locator(".ledger").getByText("真空包装大米").count(), 0);
    await page.locator(".ledger").getByText("小米", { exact: true }).waitFor();
    await click("按已有推演");
    assert((await page.locator(".deficit").count()) > 0);
    await click("全家");
    await click("采购清单");
    await page.locator(".line button").filter({ hasText: "全麦意面" }).first().click();
    await click("查看用餐日期");
    await Promise.all(
      ["按已有推演", "全家"].map(async (name) =>
        assert.equal(
          await page.getByRole("button", { name, exact: true }).getAttribute("aria-pressed"),
          "true",
        ),
      ),
    );
    await click("调整食材");
    await page.getByLabel("全麦意面份数").waitFor();
    await click("综合");
    await click("居家盘点");
    await page.getByRole("button", { name: /即食压缩饼干.*缺 39 包/ }).click();
    await page.getByLabel("库存", { exact: true }).fill("17");
    await page.getByLabel("库存", { exact: true }).press("Enter");
    await page.keyboard.press("Escape");
    await click("生存指南");
    await page.getByRole("button", { name: /即食压缩饼干.*需 17 包.*库存足够/ }).waitFor();
    await page.getByRole("button", { name: /包装饮用水.*需 4 桶/ }).waitFor();
    await click("每日餐单");
    await page.getByRole("button", { name: /即食压缩饼干.*39 包.*已有 17 包/ }).waitFor();
    await click("采购清单");
    await page.locator(".search input").fill("应急口粮");
    await page.locator(".line").filter({ hasText: "22 包" }).first().waitFor();
    await page.locator(".search input").fill("包装饮用水");
    await page.locator(".line").filter({ hasText: "216 桶" }).first().waitFor();
    await click("营养分析");
    await click("食物成分库");
    await page.getByLabel("查食物成分").fill("169702");
    assert.equal(await page.locator(".ledger tbody tr").count(), 1);
    await page.evaluate(() =>
      localStorage.setItem("ark-v1", '{"p":{"days":-1},"stock":{"rice":5}}'),
    );
    await page.reload();
    await page.getByText("存档异常，暂停保存").waitFor();
    await page.getByLabel("增加人数").click();
    assert.equal(
      await page.evaluate(() => JSON.parse(localStorage.getItem("ark-v1")).stock.rice),
      5,
    );
    await click("居家盘点");
    const [original] = await Promise.all([
      page.waitForEvent("download"),
      page.getByText("下载异常原存档").click(),
    ]);
    assert.equal(
      await readFile(await original.path(), "utf8"),
      '{"p":{"days":-1},"stock":{"rice":5}}',
    );
    page.once("dialog", (dialog) => dialog.accept());
    await page.locator("input[type=file]").setInputFiles(await file.path());
    await page.getByText("已恢复备份").waitFor();
    await page.reload();
    await page.getByLabel("加入首周鲜食").waitFor();
    assert.equal(await page.locator(".bar small").count(), 0);
    console.log("Offline reload, saved data protection and backup round trip passed");
  } finally {
    await server.close();
  }
} finally {
  await browser.close();
}
