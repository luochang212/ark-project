// Bounded verification against integer specifications, independent of the qty functions.
import { bounds } from "../src/model.ts";
import assert from "node:assert/strict";
import {
  amount,
  calculate,
  catalog,
  defaults,
  ledger,
  macroPercent,
  modes,
  scenes,
} from "../src/planner.ts";
import { tasks } from "../src/home.ts";
import { extraCodes, families, shares } from "../src/ration.ts";
import { nutrientMap, nutrientRefs } from "../src/nutrients.ts";
import { calendar, meals } from "../src/menu.ts";

const items = Object.fromEntries(catalog.map((i) => [i.id, i]));
assert(!items.rain);
for (const [, ids] of tasks) for (const id of ids) assert(Object.hasOwn(items, id), id);

// Registry completeness: silent fallbacks elsewhere must not hide data drift.
// nutrientMap keys must back a catalog item or a substitution candidate, and
// every extraCode must point at an existing FDC record.
const fdcCodes = new Set(nutrientRefs.map((row) => row.code));
assert.equal(fdcCodes.size, nutrientRefs.length, "成分库 FDC 编号重复");
for (const row of nutrientRefs) {
  assert.equal(row.values.length, 24, row.code);
  assert(
    row.values.every((v) => v === null || Number.isFinite(v)),
    row.code,
  );
}
for (const [id, code] of Object.entries(nutrientMap))
  assert(fdcCodes.has(code), "缺少成分记录 " + id + "/" + code);
const familyIds = new Set(Object.values(families).flat());
for (const id of Object.keys(nutrientMap))
  assert(catalog.some((i) => i.id === id) || familyIds.has(id), "dead nutrientMap key: " + id);
for (const [base, codes] of Object.entries(extraCodes))
  for (const code of codes) {
    const ref = nutrientRefs.find((r) => r.code === code);
    assert(ref, "missing FDC record: " + base + "/" + code);
    // A candidate may stay out of its family only when a macro value is missing.
    if (!families[base].includes("fdc-" + code))
      assert(
        ref.values.slice(0, 5).some((v) => v === null),
        "silently dropped candidate: " + base + "/" + code,
      );
  }

// In these bounds all products are exact integers below Number.MAX_SAFE_INTEGER.
// Both inequalities are necessary: enough stock AND one fewer package would be insufficient.
function covers(id, p, required, size) {
  const n = amount(items[id], p);
  if (!(Number.isSafeInteger(n) && n >= 0 && n * size >= required && (n - 1) * size < required))
    assert.fail(JSON.stringify({ id, p, n, required, size }));
}
const plan = (mode, people, days, kcal, level = 1) => ({
  scene: mode === "combined" ? "cold" : mode,
  combined: mode === "combined",
  people,
  days,
  kcal,
  level,
});
let checked = 0;
for (const mode of modes)
  for (let people = 1; people <= bounds.people.max; people++)
    for (let days = 1; days <= 3660; days++) {
      const p = plan(mode, people, days, 2500);
      const liters = mode === "heat" || mode === "combined" ? 6 : 4;
      covers("water", p, liters * people * days, 5);
      covers("purification", p, liters * people * Math.min(days, 14), 50);
      covers("iodized-salt", p, 2 * people * days, 250);
      covers("cook", p, people, 4);
      covers("clothes", p, people, 1);
      covers("bags", p, Math.floor((people + 2) / 3) * days, 30);
      for (const [id, period] of [
        ["brush", 90],
        ["paste", 60],
        ["floss", 100],
      ]) {
        assert.equal(amount(items[id], p), people * (1 + Math.floor((days - 1) / period)), id);
      }
      checked++;
    }
console.log(checked, "mode / people / days combinations checked");

// All longer horizons collapse to the same capped reserve duration.
let reserves = 0;
for (const mode of modes)
  for (let people = 1; people <= bounds.people.max; people++)
    for (let days = 1; days <= 8; days++) {
      const p = plan(mode, people, days, 1800);
      const duration = Math.min(days, mode === "combined" || mode === "war" ? 7 : 3);
      for (; p.kcal <= 3500; p.kcal++) {
        let required = duration * people * p.kcal;
        // 综合方案另须覆盖每个情境按自身热量目标计算的储备。
        if (mode === "combined")
          for (const scene of scenes)
            required = Math.max(
              required,
              Math.min(days, scene === "war" ? 7 : 3) * people * defaults[scene],
            );
        covers("crackers", p, required, 450);
        reserves++;
      }
    }
console.log(reserves, "reserve budgets checked");

const seeds = [
  1, 2, 3, 6, 7, 8, 13, 14, 15, 30, 59, 90, 179, 180, 181, 360, 365, 730, 731, 1001, 3661,
];
let menus = 0;
for (const mode of modes)
  for (const level of [0, 1, 2])
    for (const [j, days] of seeds.entries()) {
      const p = plan(
        mode,
        [1, 2, 7, 50][j % 4],
        days,
        [1800, 1801, 2100, 2499, 2500, 3500][j % 6],
        level,
      );

      // 综合方案低于某个情境的热量目标时，仍须满足该情境的断炊储备。
      if (mode === "combined" && j % 3 === 0) {
        p.targets = { war: 3500, heat: 3200 };
        p.kcal = 1800;
      }
      // Exercise every replacement as a sole choice as well as uneven mixes.
      p.weights = {};
      for (const [base, ids] of Object.entries(families)) {
        const index = (j + level * seeds.length) % ids.length;
        p.weights[ids[index]] = 1;
        if (mode === "combined") p.weights[ids[(index + 1) % ids.length]] = 99;
        const weights = shares(p, base);
        assert(Math.abs(Object.values(weights).reduce((a, b) => a + b, 0) - 1) < 1e-12);
      }
      const result = calculate(p);
      const { need, n } = result;
      const pct = macroPercent(n);
      assert.equal(
        pct.reduce((sum, x) => sum + Math.round(10 * x), 0),
        1000,
      );
      const energy = [4 * n[1], 9 * n[2], 4 * n[3]];
      for (const [k, x] of pct.entries())
        assert(Math.abs(x - (100 * energy[k]) / energy.reduce((a, b) => a + b)) < 0.100001);
      const stock = {};
      const { missing } = ledger(result, stock);
      for (const i of catalog) {
        if (p.combined && !i.nut)
          for (const scene of scenes)
            assert(
              need(i) >=
                amount(i, {
                  ...p,
                  scene,
                  combined: false,
                  kcal: p.targets?.[scene] ?? defaults[scene],
                }),
              i.id + " / " + scene,
            );
        for (const v of [0, Math.max(0, need(i) - 1), need(i), need(i) + 1]) {
          stock[i.id] = v;
          assert.equal(v + missing(i), Math.max(v, need(i)), i.id);
        }
      }
      if (p.combined || mode === "heat") assert.equal(need(items.cocoa), 0);
      assert.equal(need(items.apple), p.people * Math.min(7, days));
      const sum = [0, 0, 0, 0, 0],
        grams = {};
      const schedule = calendar(p);
      for (const [d, parts] of schedule.entries()) {
        let kcal = 0;
        for (const dish of meals(parts, d + 1))
          for (const { item, g } of dish.ingredients) {
            assert(g > 0 && Number.isFinite(g) && need(item) > 0, item.id);
            grams[item.id] = (grams[item.id] ?? 0) + g;
            const packs = g / item.grams;
            kcal += packs * item.nut[0];
            for (let k = 0; k < 5; k++) sum[k] += packs * item.nut[k];
          }
        assert(Math.abs(kcal - p.people * p.kcal) < 1e-4, JSON.stringify({ p, d, kcal }));
        menus++;
      }
      for (const i of catalog.filter((item) => item.nut)) {
        const used = grams[i.id] ?? 0;
        const surplus = need(i) * i.grams - used;
        assert(
          surplus >= -1e-5 && surplus < i.grams - 1e-5,
          JSON.stringify({ p, id: i.id, surplus }),
        );
        if (i.unit === "罐") assert(Math.abs(surplus) < 1e-5);
      }
      for (let k = 0; k < 5; k++) assert(Math.abs(sum[k] / days / p.people - n[k]) < 1e-6);
    }
console.log(menus, "substituted daily menus balanced against all five nutrient totals");
