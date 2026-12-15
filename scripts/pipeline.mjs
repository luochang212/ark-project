import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { valid } from "../src/archive.ts";
import { bounds } from "../src/model.ts";
import { calendar, meals, nutrients } from "../src/menu.ts";
import { newPlan, calculate, ledger, modes, levels, switchMode } from "../src/planner.ts";
import { csv, matrixRows, shoppingRows } from "../src/export.ts";
import { nutrientSources } from "../src/sources.ts";

const original = JSON.stringify(newPlan());
const id = "custom-" + "a".repeat(32);
const food = {
  id,
  name: '豆干,"原味"',
  spec: "200 g",
  unit: "袋",
  target: 2,
  food: { grams: 200, daily: 17.5 },
};
const base = {
  ...newPlan(),
  people: 3,
  kcal: 2345,
  targets: { combined: 2000, heat: 2760 },
  portions: { rice: 0, millet: 81.5, sardines: 30 },
  custom: [food],
};
const stock = { [id]: 3, millet: 4, retired: 8 };
for (const days of [1, 13, 91, 360, 731, 3661]) {
  const p = { ...base, days };
  const before = JSON.stringify({ p, stock });
  assert(valid(JSON.parse(before)));
  const table = matrixRows(p);
  const rows = new Map(table.slice(1).map((r) => [r[0], r]));
  assert.equal(rows.size, table.length - 1);
  assert.equal(rows.get(id)[5], p.people);
  assert.equal(rows.get(id)[6], days);
  assert(csv(table).includes('"豆干,""原味"""'));
  for (const [j, mode] of modes.entries()) {
    for (const level of levels.keys()) {
      const variant = { ...switchMode(p, mode), level };
      const result = calculate(variant);
      const inventory = ledger(result, stock);
      const shopping = shoppingRows(result, inventory);
      assert.equal(shopping.length, result.active.length + 1);
      for (const item of result.items) {
        const quantity = result.need(item);
        assert.equal(rows.get(item.id)[7 + j * levels.length + level], quantity);
        assert(Number.isSafeInteger(quantity) && quantity >= 0);
      }
      for (const [k, item] of result.active.entries()) {
        const required = result.need(item),
          have = stock[item.id] ?? 0;
        assert.deepEqual(shopping[k + 1].slice(9, 12), [
          required,
          have,
          Math.max(0, required - have),
        ]);
      }
      assert.equal(result.need(food), Math.max(2, Math.ceil((p.people * days * 17.5) / 200)));
    }
  }
  const schedule = calendar(p);
  const sums = [0, 0, 0, 0, 0];
  for (const [d, parts] of schedule.entries()) {
    for (const dish of meals(parts, d + 1)) {
      nutrients(dish.ingredients).forEach((n, k) => (sums[k] += n));
    }
  }
  const result = calculate(p);
  for (const item of schedule.active) {
    const consumed = schedule.used(item, p.days);
    assert(Math.abs(consumed - item.qty(p) * item.grams) < 1e-4, item.id);
    assert(consumed <= result.need(item) * item.grams + 1e-4);
  }
  result.n.forEach((total, k) => {
    const report = nutrientSources(result.active, p, k);
    assert.equal(report.missing.length, 1);
    assert(Math.abs(total - report.total) < 1e-6);
    assert(Math.abs(total - sums[k] / days / p.people) < 1e-6);
  });
  assert.equal(JSON.stringify({ p, stock }), before);
}
assert.equal(JSON.stringify(newPlan()), original);
const large = {
  ...base,
  days: 1000000,
  people: bounds.people.max,
  custom: [{ ...food, food: { grams: bounds.grams.min, daily: bounds.daily.max } }],
};
const full = calculate(large);
assert(valid({ p: large, stock: Object.fromEntries(full.items.map((i) => [i.id, full.need(i)])) }));
for (const days of [0, -1, 1.5, bounds.days.max + 1, NaN, Infinity, "360"]) {
  const p = { ...base, days };
  assert(!valid({ p, stock }));
  assert.throws(() => calculate(p), RangeError);
  assert.throws(() => calendar(p), RangeError);
}
assert(!valid({ p: base, stock: { rice: Number.MAX_SAFE_INTEGER + 1 } }));
const dir = mkdtempSync(join(tmpdir(), "ark-matrix-"));
const run = (...args) =>
  spawnSync(process.execPath, ["scripts/matrix.mjs", ...args], { encoding: "utf8" });
try {
  const input = join(dir, "backup.json"),
    out = join(dir, "matrix.csv");
  const backup = JSON.stringify({ p: base, stock });
  writeFileSync(input, backup);
  for (const days of ["-1", "1.2", "invalid", String(bounds.days.max + 1)]) {
    assert.notEqual(run("--days", days, "--output", out).status, 0);
    assert(!existsSync(out));
  }
  const result = run("--input", input, "--days", "360", "--people", "2", "--output", out);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(out, "utf8"), csv(matrixRows({ ...base, days: 360, people: 2 })));
  assert.equal(readFileSync(input, "utf8"), backup);
  assert.notEqual(run("--output", input).status, 0);
  assert.equal(readFileSync(input, "utf8"), backup);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log("方案、餐单、库存、营养和矩阵跨输入校验通过");
