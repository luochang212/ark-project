import { readFile } from "node:fs/promises";
import { preview } from "vite";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const stored = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem("ark-v1")));
// 离线 HTML 是本项目的副本，必须带上本仓库的 ISC 声明与第三方许可。
const built = await readFile(new URL("../dist/index.html", import.meta.url), "utf8");
assert(built.includes(await readFile(new URL("../LICENSE", import.meta.url), "utf8")));
assert(built.includes(await readFile(new URL("../MODEL.md", import.meta.url), "utf8")));
assert.match(built, /Cole Bemis/);
assert.match(built, /Lucide Icons and Contributors/);
assert.match(built, /@endfield-ui\/react/);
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
      await tier("极寒");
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
      const inventoryTab = page.getByRole("button", { name: "采购清单", exact: true });
      const corner = await inventoryTab.evaluate((el) => getComputedStyle(el).clipPath);
      assert.notEqual(corner, "none");
      await page.getByRole("button", { name: "居家盘点", exact: true }).click();
      assert.equal(await inventoryTab.evaluate((el) => getComputedStyle(el).clipPath), corner);
      const stockSearch = page.getByLabel("搜索库存");
      await stockSearch.fill("遮阳帘");
      const shade = page.getByLabel("遮阳帘与遮阳网库存", { exact: true });
      await shade.click();
      await shade.fill("2");
      await shade.press("Enter");
      await page.getByRole("button", { name: /^计划外库存/ }).click();
      assert.equal(await shade.inputValue(), "2");
      await page.getByRole("button", { name: "极热", exact: true }).click();
      assert.equal(await shade.count(), 0);
      await page.getByRole("button", { name: /^有库存/ }).click();
      assert.equal(await shade.inputValue(), "2");
      await page.locator(".stock-gap").getByText("已备齐").waitFor();
      await page.getByLabel("减少遮阳帘与遮阳网库存").click();
      assert.equal(await shade.inputValue(), "1");
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.getByRole("button", { name: "极寒", exact: true }).click();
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
      assert.equal(await page.locator(".dose strong").innerText(), "2,100");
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
      await page.evaluate(() => window.scrollTo(0, 1900));
      await page.getByRole("button", { name: "采购清单", exact: true }).click();
      assert.equal(await page.evaluate(() => window.scrollY), 0);
      const status = page.getByRole("combobox", { name: "采购状态" });
      await status.click();
      await page.getByRole("option", { name: "待购" }).click();
      assert.equal(await page.locator(".line input:checked").count(), 0);
      await page.getByRole("button", { name: "每日餐单", exact: true }).click();
      const consumption = page.locator(".meal-panel .ledger");
      assert.equal(
        await consumption.evaluate((el) => el.scrollHeight - el.clientHeight),
        0,
        "全家食材消耗应随页面纵向滚动",
      );
      const dinner = page.locator(".dish").filter({ hasText: "晚餐" });
      const trigger = dinner.getByRole("button", { name: "本餐营养" });
      const nutrition = dinner.getByRole("group", { name: "晚餐营养" });
      await dinner.evaluate((el) => el.scrollIntoView({ block: "center" }));
      const mealLayout = () =>
        page
          .locator(".dish, .dish-trigger, .dish-list + .meal-panel")
          .evaluateAll((nodes) => nodes.map((el) => el.getBoundingClientRect().toJSON()));
      const before = await mealLayout();
      await trigger.hover();
      assert.deepEqual(await mealLayout(), before);
      await trigger.click();
      await nutrition.waitFor();
      assert.equal(await nutrition.locator("dd").count(), 4);
      assert.deepEqual(await mealLayout(), before);
      const panel = await nutrition.boundingBox();
      assert(panel.y + panel.height <= (await trigger.boundingBox()).y);
      await page.keyboard.press("Escape");
      await nutrition.waitFor({ state: "hidden" });
      assert.deepEqual(await mealLayout(), before);
      await trigger.click();
      await dinner.getByText("晚餐", { exact: true }).click();
      await nutrition.waitFor({ state: "hidden" });
      const week = page.getByRole("combobox", { name: "选择周次" });
      await week.click();
      await page.getByRole("option", { name: "第 2 周", exact: true }).click();
      assert.equal(await page.getByLabel("餐单日期").inputValue(), "8");
      await week.press("Enter");
      await page.getByRole("option", { name: "第 2 周", selected: true }).waitFor();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Escape");
      await page.getByRole("listbox").waitFor({ state: "hidden" });
      assert.equal(await page.getByLabel("餐单日期").inputValue(), "8");
      console.log(width, download.suggestedFilename());
    }),
  );
  const phone = await browser.newPage({
    viewport: { width: 320, height: 700 },
    isMobile: true,
    hasTouch: true,
    offline: true,
  });
  phone.setDefaultTimeout(8000);
  await phone.goto(new URL("../dist/index.html", import.meta.url).href);
  const themeButton = phone.getByRole("button", { name: /^切换[亮暗]色$/ });
  assert.equal(await themeButton.count(), 1);
  await themeButton.tap();
  assert.equal(await phone.locator("html").getAttribute("data-theme"), "dark");
  await phone.reload();
  await phone.getByRole("button", { name: "切换亮色" }).tap();
  assert.equal(await phone.locator("html").getAttribute("data-theme"), "light");
  const categories = phone.locator("aside section").first();
  assert(await categories.evaluate((el) => el.scrollWidth <= el.clientWidth));
  assert(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await phone.evaluate(() => window.scrollTo(0, 1200));
  const header = await phone.locator(".labels").boundingBox();
  const tabs = await categories.boundingBox();
  assert(header.y >= tabs.y + tabs.height);
  await phone.getByRole("button", { name: /居家用品/ }).tap();
  await phone.locator(".line").filter({ hasText: "指甲剪" }).first().waitFor();
  await phone
    .locator(".mark")
    .first()
    .tap({ position: { x: 4, y: 20 } });
  assert(await phone.locator(".mark input").first().isChecked());
  await phone.getByRole("combobox", { name: "采购状态" }).tap();
  await phone.getByRole("option", { name: "已备齐" }).tap();
  assert.equal(await phone.locator(".line").count(), 1);
  await phone.close();
  // Serve test revisions without modifying the production artifact.
  let upgrade = "";
  const sw = await readFile(new URL("../dist/sw.js", import.meta.url), "utf8");
  const root = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  try {
    const page = await browser.newPage();
    await page.goto(root.resolvedUrls.local[0]);
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated");
    await page.context().setOffline(true);
    await page.reload();
    await page.locator(".line").first().waitFor();
    await page.close();
  } finally {
    await root.close();
  }
  const base = "/ark-project/";
  const server = await preview({
    // 单文件插件会覆盖 base，预览时只需提供构建产物。
    configFile: false,
    base,
    preview: { host: "127.0.0.1", port: 0 },
    plugins: [
      {
        name: "test-worker-upgrade",
        configurePreviewServer(previewServer) {
          previewServer.middlewares.use((req, res, next) => {
            if (!upgrade || req.url !== base + "sw.js") return next();
            res.setHeader("Content-Type", "text/javascript");
            res.end(sw.replace(/const version="[^"]+"/, `const version="${upgrade}"`));
          });
        },
      },
    ],
  });
  try {
    assert.equal(new URL(server.resolvedUrls.local[0]).pathname, base);
    const atlas = await browser.newPage({ reducedMotion: "reduce" });
    atlas.setDefaultTimeout(6000);
    await atlas.goto(server.resolvedUrls.local[0] + "adr/");
    assert.equal(await atlas.locator("html").getAttribute("data-atlas-theme"), "signal");
    assert.equal(await atlas.locator("h1").innerText(), "方舟计划");
    await atlas.context().setOffline(true);
    const card = atlas.locator("#cards-view .decision-card").first();
    const title = await card.locator("h3").innerText();
    async function checkAtlas(width) {
      await atlas.setViewportSize({ width, height: 900 });
      assert(await atlas.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await atlas.locator("#directory-search").fill(title);
      await card.click();
      await atlas.locator("#reader[open]").getByText(title, { exact: true }).first().waitFor();
      await atlas.keyboard.press("Escape");
      await atlas.locator("#reader").waitFor({ state: "hidden" });
    }
    await checkAtlas(1280);
    await checkAtlas(390);
    await atlas.close();
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(server.resolvedUrls.local[0] + "#home");
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    assert.equal(await page.locator(".bar small, .bar .lucide-hard-drive").count(), 0);
    await page.getByRole("button", { name: "切换暗色" }).click();
    await page.context().setOffline(true);
    await page.reload();
    await page.locator(".stock-name").filter({ hasText: "卷心菜" }).waitFor();

    await page.getByRole("button", { name: "切换暗色", pressed: true }).waitFor();
    await page.getByRole("button", { name: "切换亮色", pressed: false }).waitFor();
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
    await page.locator(".add-stock").click();
    await page.getByRole("button", { name: "冷冻猪肉", exact: true }).click();
    await page.getByLabel("实有库存", { exact: true }).fill("2");
    await page.getByLabel("登记为食品").check();
    await page.getByText("营养信息（选填）").click();
    await page.getByLabel("搜索同类食品").fill("169756");
    await page.locator(".food-results button").first().click();
    await page.getByLabel("蛋白质 · g", { exact: true }).fill("0");
    await page.getByLabel("全家目标", { exact: true }).fill("5");
    await page.locator(".custom-form").getByText("待购 3 包").waitFor();
    await page.getByRole("button", { name: "保存物资" }).click();
    await page.getByRole("button", { name: /冷冻猪肉.*缺 3 包/ }).waitFor();
    const openBackup = () => page.getByRole("button", { name: "数据与设备", exact: true }).click();
    const firstStock = page.locator(".stock-row").first();
    const beforeBackup = await firstStock.boundingBox();
    await openBackup();
    const legal = page.locator(".legal-notice");
    await legal.locator("summary").click();
    const legalText = await legal.innerText();
    for (const text of [
      "CC BY 4.0",
      "独立发布衍生产品",
      "public/icon.svg",
      "ISC License",
      "Chang Luo",
    ]) {
      assert(legalText.includes(text));
    }
    await legal.locator("summary").click();
    assert.deepEqual(await firstStock.boundingBox(), beforeBackup);
    const [customFile] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "下载备份", exact: true }).click(),
    ]);
    await page.keyboard.press("Escape");
    assert.deepEqual(await firstStock.boundingBox(), beforeBackup);
    await page.getByRole("button", { name: "采购清单", exact: true }).click();
    await page.locator(".search input").fill("冷冻猪肉");
    assert.equal(await page.locator(".line .shortage").innerText(), "3 包");
    await page.getByLabel("冷冻猪肉备齐").check();
    await page.locator(".search input").fill("");
    await page.getByRole("button", { name: "居家盘点", exact: true }).click();
    await page.getByRole("button", { name: /冷冻猪肉.*已备齐/ }).click();
    await page.getByLabel("物资名称", { exact: true }).fill("冷冻猪肉块");
    await page.getByRole("button", { name: "保存物资" }).click();
    await page.getByRole("button", { name: "采购清单", exact: true }).click();
    const renamed = page.getByLabel("冷冻猪肉块备齐");
    await renamed.uncheck();
    assert.equal(
      await page
        .locator(".line")
        .filter({ hasText: "冷冻猪肉块" })
        .locator(".shortage")
        .innerText(),
      "3 包",
    );
    await page.getByRole("button", { name: "居家盘点", exact: true }).click();
    await page.getByRole("button", { name: /冷冻猪肉块.*缺 3 包/ }).click();
    await page.getByLabel("全家目标", { exact: true }).fill("0");
    await page.getByRole("button", { name: "保存物资" }).click();
    const removeCustom = async () => {
      page.once("dialog", (dialog) => dialog.accept());
      await page.getByRole("button", { name: "删除物资" }).click();
      assert.equal(await page.locator(".stock-name").filter({ hasText: "冷冻猪肉" }).count(), 0);
    };
    await page.getByRole("button", { name: /冷冻猪肉.*计划外/ }).click();
    await removeCustom();
    await openBackup();
    const importFile = page.locator("input[type=file]");
    await importFile.setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });
    await page.getByText("无法识别备份，原库存已保留。").waitFor();
    await importFile.setInputFiles(await customFile.path());
    await page.getByRole("button", { name: "取消", exact: true }).click();
    assert.equal(await page.locator(".stock-name").filter({ hasText: "冷冻猪肉" }).count(), 0);
    await importFile.setInputFiles(await customFile.path());
    await page.getByRole("button", { name: "确认覆盖并恢复" }).click();
    await page.getByText("已恢复备份").waitFor();
    await page.reload();
    await page.getByRole("button", { name: /冷冻猪肉.*缺 3 包/ }).click();
    assert.equal(await page.getByLabel("蛋白质 · g", { exact: true }).inputValue(), "0");
    await page
      .getByText(/FDC 169756/)
      .first()
      .waitFor();
    await removeCustom();
    await openBackup();
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "下载备份", exact: true }).click(),
    ]);
    const legacy = JSON.parse(await readFile(await file.path(), "utf8"));
    legacy.p.fresh = false;
    legacy.stock.rain = 2;
    legacy.stock.otc = 1;
    legacy.stock["retired-item"] = 3;
    await page.locator("input[type=file]").setInputFiles({
      name: "legacy.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(legacy)),
    });
    await page.getByRole("button", { name: "确认覆盖并恢复" }).click();
    await page.getByText("已恢复备份").waitFor();
    await page.locator(".stock-name").filter({ hasText: "卷心菜" }).waitFor();
    const stocked = await page.locator(".stock-views button").nth(1).locator("b").innerText();
    assert.equal(stocked, "0");
    await page
      .locator(".stock-backup")
      .getByText(/ · 0 项有库存$/)
      .waitFor();
    await page.getByRole("button", { name: "关闭数据面板" }).click();
    await page.getByRole("button", { name: /换洗衣物与雨具.*缺 1/ }).waitFor();
    assert.equal(await page.getByText("折叠雨伞").count(), 0);
    await openBackup();
    const [restored] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "下载备份", exact: true }).click(),
    ]);
    assert.equal(JSON.parse(await readFile(await restored.path(), "utf8")).stock.rain, 2);
    await page.keyboard.press("Escape");
    const click = (name) => page.getByRole("button", { name, exact: true }).first().click();
    await click("生存指南");
    await page
      .locator("#chapter-0 h2")
      .getByText(/中国大陆 120/)
      .first()
      .waitFor();
    await page.emulateMedia({ media: "print" });
    assert(await page.locator(".paper .emergency-card").isVisible());
    await page.emulateMedia({ media: "screen" });
    const columns = () =>
      page
        .locator("#chapter-0 dd:first-of-type, #chapter-1 dd:first-of-type")
        .evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().left));
    const guideNav = page.getByRole("navigation", { name: "指南目录", includeHidden: true });
    assert(await guideNav.isHidden());
    async function checkAlignment(width) {
      await page.setViewportSize({ width, height: 844 });
      const positions = await columns();
      assert.equal(positions.length, 2);
      assert.equal(positions[0], positions[1]);
    }
    await checkAlignment(1280);
    await checkAlignment(390);
    assert.equal(await guideNav.getByRole("button").count(), 5);
    await page.getByRole("button", { name: /05.*家庭药箱/ }).click();
    const navBottom = await guideNav.evaluate((el) => el.getBoundingClientRect().bottom);
    assert(
      await page.locator("#chapter-4 h2").evaluate((el, boundary) => {
        const { top, bottom } = el.getBoundingClientRect();
        return top >= boundary && bottom <= innerHeight;
      }, navBottom),
    );
    await page.setViewportSize({ width: 1280, height: 720 });
    const allergy = page.getByRole("button", { name: /抗过敏药.*目标/ });
    await allergy.click();
    await page.getByText(/旧清单登记了/).waitFor();
    await click("增加抗过敏药目标");
    await page.keyboard.press("Escape");
    await page.reload();
    await page.getByRole("button", { name: /抗过敏药.*目标 1 盒.*已有 0 盒/ }).click();
    await click("恢复默认目标");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /抗过敏药.*目标 0 盒/ }).waitFor();
    await click("采购清单");
    const horizon = 360;
    const duration = page.getByLabel("天数", { exact: true });
    await duration.fill(String(horizon));
    await duration.press("Enter");
    await page.getByLabel("更多清单操作").click();
    const [matrix] = await Promise.all([page.waitForEvent("download"), click("导出需求矩阵")]);
    assert.equal(matrix.suggestedFilename(), "需求矩阵-1人-" + horizon + "天.csv");
    const waterRow = (await readFile(await matrix.path(), "utf8"))
      .split("\r\n")
      .find((line) => line.startsWith('"water",'));
    assert(waterRow.includes('"1","' + horizon + '","' + Math.ceil((4 * horizon) / 5) + '"'));
    await page.reload();
    assert.equal(await duration.inputValue(), String(horizon));
    await page.locator(".line button").first().click();
    await page.getByText("每 100 g 营养成分").waitFor();
    await click("查看用餐日期");
    await page.getByRole("combobox", { name: "用餐日期" }).click();
    const date = page.getByRole("option").last();
    const expectedDay = (await date.innerText()).match(/\d+/)[0];
    await date.click();
    assert.equal(await page.getByLabel("餐单日期").inputValue(), expectedDay);
    await click("调整食材");
    const riceInput = page.getByLabel("真空包装大米每日克数");
    await riceInput.fill("0");
    await riceInput.press("Enter");
    const milletInput = page.getByLabel("小米每日克数");
    await milletInput.fill("100");
    await milletInput.press("Enter");
    await click("＋ 新增食品");
    await page.getByLabel("食品名称").fill("本地豆干");
    await page.getByLabel("每包装克数").fill("250");
    await page.getByLabel("每人每日克数").fill("20");
    await page.getByText("营养信息（选填）").click();
    await page.getByLabel("热量 · kcal").fill("170");
    await click("保存食品");
    await page.getByLabel("本地豆干每日克数").waitFor();
    await page.evaluate(() => navigator.locks.request("ark-v1", () => {}));
    assert.equal(
      (await stored(page)).p.custom.find((i) => i.name === "本地豆干").food.values[0],
      170,
    );
    await click("营养概览");
    await page.locator(".topics button").filter({ hasText: "蛋白质" }).click();
    await page.locator(".reading small").filter({ hasText: "本地豆干" }).waitFor();
    await click("每日餐单");
    await page.getByLabel("餐单日期").fill(String(horizon));
    await page.getByLabel("餐单日期").press("Enter");
    await page.getByText("第 " + horizon + " 天 · 全家食材消耗").waitFor();
    assert.equal(await page.locator(".ledger").getByText("真空包装大米").count(), 0);
    await page.locator(".ledger").getByText("小米", { exact: true }).waitFor();
    const mealItems = page.locator(".dish .ingredients button");
    assert.equal(await mealItems.filter({ hasText: "真空包装大米" }).count(), 0);
    assert((await mealItems.filter({ hasText: "小米" }).count()) > 0);
    const dates = await page.locator(".week button").allTextContents();
    assert.deepEqual(
      dates.map((text) => text.replaceAll(" ", "")),
      Array.from(
        { length: 1 + ((horizon - 1) % 7) },
        (_, i) => "第" + (horizon - ((horizon - 1) % 7) + i) + "天",
      ),
    );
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
    await page.getByLabel("全麦意面每日克数").waitFor();
    page.once("dialog", (d) => d.accept());
    await click("恢复推荐");
    await page.getByLabel("本地豆干每日克数").evaluate((el) => {
      if (el.value !== "0") throw Error("reset failed");
    });
    await click("综合");
    await click("居家盘点");
    const crackers = page.getByLabel("即食压缩饼干库存", { exact: true });
    await crackers.fill("17");
    await crackers.press("Enter");
    await page.getByRole("button", { name: /即食压缩饼干.*缺 22 包/ }).click();
    assert.equal(await page.getByLabel("库存", { exact: true }).inputValue(), "17");
    await page.keyboard.press("Escape");
    await click("生存指南");
    await page.locator(".guide .stats").getByText("4 桶", { exact: true }).waitFor();
    await click("每日餐单");
    await page.getByRole("button", { name: /即食压缩饼干.*39 包.*已有 17 包/ }).waitFor();
    await click("采购清单");
    await page.locator(".search input").fill("应急口粮");
    await page.locator(".line").filter({ hasText: "22 包" }).first().waitFor();
    await page.locator(".search input").fill("包装饮用水");
    await page
      .locator(".line")
      .filter({ hasText: Math.ceil((horizon * 6) / 5) + " 桶" })
      .first()
      .waitFor();
    await click("营养分析");
    const viewer = page.locator(".viewer");
    await viewer.locator("small").filter({ hasText: "横拖旋转" }).waitFor();
    assert((await viewer.locator("button:visible").count()) <= 2);
    await click("图谱设置");
    const options = viewer.getByRole("group", { name: "图谱选项" });
    assert.equal(await options.locator("select").count(), 0);
    await options.getByRole("button", { name: "胸部" }).click();
    await options.waitFor({ state: "hidden" });
    await click("图谱设置");
    await options.getByRole("button", { name: "胸部", pressed: true }).waitFor();
    await options.getByRole("button", { name: "心脏" }).click();
    await click("单独查看 · 心脏");
    await page.locator(".dose").filter({ hasText: "钾" }).waitFor();
    await viewer.locator("canvas").press("ArrowRight");
    await click("图谱设置");
    await click("俯视人体");
    await options.getByRole("button", { name: "骨架" }).click();
    await options.getByRole("button", { name: "骨骼" }).click();
    await page.getByLabel("更多维生素与矿物质").selectOption("16");
    await page.locator(".dose").filter({ hasText: "维生素 B12" }).waitFor();
    await page.locator(".topics button").filter({ hasText: "维生素 C" }).click();
    await page.locator(".reading").filter({ hasText: "冻干红甜椒" }).waitFor();
    assert.equal(await page.locator(".contribution").count(), 3);
    assert.equal(
      await page.locator(".nutrients .forecast, .nutrients .split, .nutrients .stats").count(),
      0,
    );
    await click("图谱设置");
    await options.getByRole("button", { name: "骨架" }).click();
    await options.getByRole("button", { name: "骨骼" }).click();
    await page.locator(".dose").filter({ hasText: "钙" }).waitFor();
    await page.locator(".contribution small").first().filter({ hasText: "g" }).waitFor();
    await page.locator(".topics button").filter({ hasText: "蛋白质" }).click();
    await page.locator(".dose").filter({ hasText: "供能" }).waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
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
    await openBackup();
    const [original] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "下载异常原存档", exact: true }).click(),
    ]);
    assert.equal(
      await readFile(await original.path(), "utf8"),
      '{"p":{"days":-1},"stock":{"rice":5}}',
    );
    await page.locator("input[type=file]").setInputFiles(await file.path());
    await page.getByRole("button", { name: "确认覆盖并恢复" }).click();
    await page.getByText("已恢复备份").waitFor();
    await page.reload();
    await page.getByLabel("搜索库存").waitFor();
    assert.equal(await page.locator(".bar small").count(), 0);

    // 目录变更后的旧库存键必须仍可读取，并在后续保存中保留。
    const retired = await browser.newPage();
    await retired.goto(server.resolvedUrls.local[0]);
    await retired.evaluate(() =>
      localStorage.setItem(
        "ark-v1",
        JSON.stringify({
          version: 1,
          p: { scene: "cold", level: 1, people: 2, days: 90, kcal: 2500 },
          stock: { rice: 3, "retired-item": 2 },
        }),
      ),
    );
    await retired.reload();
    assert.equal(await retired.locator(".bar small").count(), 0);
    assert.equal(await retired.getByLabel("人数", { exact: true }).inputValue(), "2");
    await retired.getByLabel("增加人数").click();
    await retired.evaluate(() => navigator.locks.request("ark-v1", () => {}));
    assert.equal(
      await retired.evaluate(
        () => JSON.parse(localStorage.getItem("ark-v1")).stock["retired-item"],
      ),
      2,
    );
    const future = JSON.stringify({ ...legacy, version: 3, batches: [{ qty: 3 }] });
    await retired.evaluate((raw) => localStorage.setItem("ark-v1", raw), future);
    await retired.reload();
    await retired.getByText("存档异常，暂停保存").waitFor();
    await retired.getByLabel("增加人数").click();
    await retired.evaluate(() => navigator.locks.request("ark-v1", () => {}));
    assert.equal(await retired.evaluate(() => localStorage.getItem("ark-v1")), future);
    await retired.close();

    // 旧页面不能用整份快照覆盖其他页面登记的库存。
    const shared = await browser.newContext();
    const first = await shared.newPage();
    const stale = await shared.newPage();
    await Promise.all([first, stale].map((tab) => tab.goto(server.resolvedUrls.local[0])));
    const riceNeed = parseInt(
      await first
        .locator(".line")
        .filter({ hasText: "真空包装大米" })
        .locator(".shortage")
        .innerText(),
      10,
    );
    assert(riceNeed > 0);
    await first.getByLabel("真空包装大米备齐").check();
    await first.waitForFunction(
      (n) => JSON.parse(localStorage.getItem("ark-v1"))?.stock.rice === n,
      riceNeed,
    );
    await stale.getByLabel("增加人数").click();

    await stale.evaluate(() => navigator.locks.request("ark-v1", () => {}));
    assert.equal((await stored(first)).stock.rice, riceNeed);
    await stale.getByText("其他页面已更新，暂停保存").waitFor();
    await stale.getByRole("button", { name: "居家盘点", exact: true }).first().click();
    await stale.getByText(/请先下载本页备份/).waitFor();
    await stale.locator(".data-toggle").click();
    const [draft] = await Promise.all([
      stale.waitForEvent("download"),
      stale.getByRole("button", { name: "下载备份", exact: true }).click(),
    ]);
    assert.equal(JSON.parse(await readFile(await draft.path(), "utf8")).p.people, 2);
    await stale.keyboard.press("Escape");
    await stale.getByRole("button", { name: "采购清单", exact: true }).first().click();
    await stale.getByLabel("真空包装大米备齐").waitFor();
    await stale.reload();
    assert(await stale.getByLabel("真空包装大米备齐").isChecked());
    await stale.getByLabel("天数", { exact: true }).fill("93");
    await stale.reload();
    assert.equal((await stored(stale)).p.days, 93);
    await stale.locator(".line button").first().click();
    await stale.getByLabel("库存", { exact: true }).fill("3");
    await stale.reload();
    assert.equal((await stored(stale)).stock.rice, 3);
    assert.equal((await stored(stale)).p.people, 1);
    await shared.close();

    const boundary = await browser.newPage();
    await boundary.goto(server.resolvedUrls.local[0]);
    await boundary.evaluate(() => {
      const p = {
        scene: "cold",
        people: 1,
        days: 180,
        level: 1,
        kcal: 2512,
        portions: { lentils: 2500.038 / 49 },
      };
      const stock = Object.fromEntries(
        [
          "rice",
          "millet",
          "buckwheat",
          "oats",
          "milk",
          "sardines",
          "nuts",
          "walnuts",
          "veg",
          "tomato",
          "fruit",
          "pasta",
          "macaroni",
          "peas",
          "raisins",
          "dates",
          "canola",
          "cocoa",
        ].map((id) => [id, 1000]),
      );
      stock.lentils = 5;
      localStorage.setItem("ark-v1", JSON.stringify({ p, stock }));
    });
    await boundary.reload();
    await boundary.getByRole("button", { name: "每日餐单", exact: true }).first().click();
    await boundary.getByText("按已有推演").click();
    await boundary.getByText(/第 49 天首次缺料/).click();
    assert.equal(await boundary.locator(".ledger .deficit").innerText(), "缺 <0.1");
    await boundary.close();
    // 存储被拒绝必须如实提示，而不是报成存档损坏。
    const denied = await browser.newPage();
    await denied.addInitScript(() => {
      Storage.prototype.getItem = () => {
        throw new DOMException("denied", "SecurityError");
      };
      Storage.prototype.setItem = () => {
        throw new DOMException("denied", "SecurityError");
      };
    });
    await denied.goto(server.resolvedUrls.local[0] + "#home");
    await denied.getByText("浏览器禁止访问本地存储").waitFor();
    await denied.close();

    // 写盘失败时恢复备份不能提示成功。
    const readOnly = await browser.newPage();
    await readOnly.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException("quota", "QuotaExceededError");
      };
    });
    await readOnly.goto(server.resolvedUrls.local[0] + "#home");
    await readOnly.locator(".data-toggle").click();
    await readOnly.locator("input[type=file]").setInputFiles({
      name: "backup.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({
          version: 1,
          p: { scene: "cold", level: 1, people: 2, days: 90, kcal: 2500 },
          stock: { rice: 3 },
        }),
      ),
    });
    await readOnly.getByRole("button", { name: "确认覆盖并恢复" }).click();
    await readOnly.getByText("已恢复到当前页面，但保存失败").waitFor();
    await readOnly.close();

    // 预缓存失败必须上报，而不是让用户以为已经可以离线使用。
    const offline = await browser.newContext();
    await offline.route("**/icon-512.png", (route) => route.abort());
    const uncached = await offline.newPage();
    await uncached.goto(server.resolvedUrls.local[0]);
    await uncached.getByText("离线缓存失败").waitFor();
    await offline.close();

    const updated = await browser.newPage();
    updated.setDefaultTimeout(12000);
    await updated.goto(server.resolvedUrls.local[0]);
    await updated.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated");
    // A failed update must leave the last working shell available offline.
    const fallback = await browser.newPage();
    fallback.setDefaultTimeout(12000);
    await fallback.goto(server.resolvedUrls.local[0]);
    await fallback.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated");
    await fallback.getByLabel("增加人数").click();
    await fallback.context().route("**/icon-512.png", (route) => route.abort());
    upgrade = "test-failed";
    await fallback.evaluate(async () => (await navigator.serviceWorker.ready).update());
    await fallback.getByText("离线缓存失败").waitFor();
    await fallback.context().setOffline(true);
    await fallback.reload();
    assert.equal(await fallback.getByLabel("人数", { exact: true }).inputValue(), "2");
    await fallback.close();

    upgrade = "test-update";
    await updated.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      window.oldWorker = registration.active;
      await registration.update();
    });
    await updated.waitForFunction(
      () =>
        window.oldWorker.state === "redundant" &&
        navigator.serviceWorker.controller?.state === "activated",
    );
    await updated.waitForFunction(async () =>
      (await caches.keys()).some((key) => key.endsWith(":test-update")),
    );
    assert.equal(await updated.locator(".bar small").count(), 0);
    await updated.context().setOffline(true);
    await updated.reload();
    await updated.locator(".line").first().waitFor();
    await updated.close();

    console.log("Offline reload, saved data protection and backup round trip passed");
  } finally {
    await server.close();
  }
} finally {
  await browser.close();
}
