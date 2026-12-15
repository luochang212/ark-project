import { nutrientSources } from "../src/sources.ts";
import assert from "node:assert/strict";
import {
  switchMode,
  calculate,
  ledger,
  amount,
  catalog,
  defaults,
  groups,
  nutrition,
  scenes,
} from "../src/planner.ts";
assert.equal(new Set(catalog.map((i) => i.id)).size, catalog.length);
for (const item of catalog) {
  assert.equal(groups.slice(1).filter((g) => g.includes(item.cat)).length, 1);
  assert(item.note && item.name && item.spec);
}
const custom = { scene: "cold", days: 180, people: 1, level: 1, kcal: 2430 };
const combinedPlan = switchMode(custom, "combined");
assert.equal(combinedPlan.kcal, 2500);
const coldPlan = switchMode({ ...combinedPlan, kcal: 2650 }, "cold");
assert.equal(coldPlan.kcal, 2430);
assert.equal(switchMode(JSON.parse(JSON.stringify(coldPlan)), "combined").kcal, 2650);
const requiredIds = [
  "crackers",
  "water",
  "bag",
  "map",
  "battery",
  "lamp",
  "radio",
  "power",
  "signal",
  "aid",
  "cook",
];
for (const [mode, packs] of Object.entries({
  cold: 17,
  heat: 14,
  plague: 14,
  war: 33,
  combined: 39,
})) {
  let previousFoods = 0;
  for (const level of [0, 1, 2]) {
    const plan = switchMode({ ...custom, kcal: 2500, level }, mode);
    const active = catalog.filter((i) => amount(i, plan) > 0);
    for (const id of requiredIds) assert.equal(active.filter((i) => i.id === id).length, 1, id);
    for (const [id, expected] of [
      ["fever-pain", 1],
      ["ors", 3],
      ["antihistamine", 0],
    ]) {
      const medicine = catalog.find((i) => i.id === id);
      assert.equal(medicine.unit, "盒");
      assert.equal(amount(medicine, { ...plan, people: 3, days: 365 }), expected);
      for (const target of [0, 2])
        assert.equal(amount(medicine, { ...plan, medicineBoxes: { [id]: target } }), target);
    }
    const has = (id) => active.some((i) => i.id === id);
    assert.equal(has("floss"), level >= 1);
    assert.equal(has("linen"), level >= 1);
    assert.equal(has("reading-light"), level === 2);
    assert.equal(has("games"), level === 2);
    if (level === 0)
      assert.deepEqual(
        active.filter((i) => i.extra),
        [],
      );
    const foods = active.filter((i) => i.nut).length;
    assert(foods > previousFoods);
    previousFoods = foods;
    assert(Math.abs(nutrition(plan)[0] - plan.kcal) < 1e-6);
    const personal = { ...plan, weights: { millet: 1 }, excluded: ["almonds", "barley"] };
    assert.equal(shares(personal, "rice").millet, 1);
    assert.equal(shares(personal, "nuts").almonds, 0);
    for (const id of [
      "water",
      "crackers",
      "aid",
      "med-plan",
      "brush",
      "paste",
      "soap",
      "energy",
      "mask",
    ]) {
      const item = catalog.find((i) => i.id === id);
      assert.equal(amount(item, plan), amount(item, { ...plan, level: 1 }), id);
    }
    const reserve = active.find((i) => i.id === "crackers");
    assert.equal(amount(reserve, plan), packs);
    assert(!reserve.nut && !reserve.extra);
    assert(!calendar(plan).active.includes(reserve));
  }
}
let count = 0;
for (const scene of scenes)
  for (const level of [0, 1, 2])
    for (const days of [1, 3, 14, 180, 730])
      for (const people of [1, 4, 50])
        for (const kcal of [1800, defaults[scene], 3500]) {
          const p = { scene, level, days, people, kcal };
          const [energy, protein, fat, carbs, fiber] = nutrition(p);
          assert(
            Math.abs(energy - kcal) < 1e-5 && fiber >= 25 && protein > 0 && fat > 0 && carbs > 0,
          );
          for (const i of catalog) {
            const n = amount(i, p);
            assert(Number.isInteger(n) && n >= 0 && i.qty(p) >= 0, i.id);
            if (i.id === "water")
              assert.equal(n, Math.ceil((people * days * (scene === "heat" ? 6 : 4)) / 5));
          }
          count++;
        }
console.log(catalog.length, "items,", count, "plans validated");

import { calendar, meals, nutrients } from "../src/menu.ts";
import { families, shares, gramsFor, validMix } from "../src/ration.ts";
const standard = { scene: "cold", level: 1, kcal: 2500, days: 180, people: 1 };
assert(!validMix({ ...standard, excluded: families.rice }));
assert.equal(shares({ ...standard, weights: { millet: 1 } }, "rice").millet, 1);
assert.equal(shares({ ...standard, excluded: ["rice"] }, "rice").rice, 0);
let tested = 0;
for (const scene of scenes)
  for (const level of [0, 1, 2])
    for (const days of [1, 7, 180, 730]) {
      const p = {
        scene,
        days,
        people: days === 730 ? 5 : 1,
        kcal: days === 7 ? 1800 : defaults[scene],
        level,
        combined: days === 730,
        weights: days === 7 ? { flour: 1, quinoa: 3, noodles: 1, peanuts: 1 } : undefined,
      };
      const result = calendar(p);
      for (const [j, items] of result.entries()) {
        const mealsToday = meals(items, j + 1);
        const parts = mealsToday.flatMap((m) => m.ingredients);
        const target = p.kcal * p.people;
        assert(Math.abs(nutrients(parts)[0] - target) < 1e-4);
        for (const dish of mealsToday.slice(1, 3)) {
          const ratio = nutrients(dish.ingredients)[0] / target;
          assert(ratio > 0.22 && ratio < 0.43);
        }
        for (const { item, g } of items) {
          const used = parts.filter((x) => x.item === item).reduce((v, x) => v + x.g, 0);
          assert(Math.abs(used - g) < 1e-5);
          if (item.unit === "罐")
            assert(Math.abs(g / item.grams - Math.round(g / item.grams)) < 1e-6);
        }
        tested++;
      }
      for (const i of result.active) {
        const last = result.used(i, p.days);
        assert(Math.abs(last - gramsFor(i, p)) < 1e-5);
        assert(last <= amount(i, p) * i.grams + 1e-5);
      }
    }
console.log(tested, "daily menus reconciled");

// 综合方案的断炊口粮必须不低于任一情境按自身热量目标的需求。
const war = { ...switchMode(custom, "war"), kcal: 3000 };
const low = { ...switchMode(war, "combined"), kcal: 2000 };
const reserveItem = catalog.find((i) => i.id === "crackers");
assert.equal(amount(reserveItem, { ...low, combined: false, scene: "war", kcal: 3000 }), 47);
assert.equal(amount(reserveItem, low), 47);
assert.throws(() => switchMode(custom, "nope"));

import { valid } from "../src/archive.ts";
const archive = { p: custom, stock: { rice: 2 } };
assert(valid(archive));
assert(valid({ ...archive, version: 1 }));
for (const version of [0, 2, null, "1"]) assert(!valid({ ...archive, version }));
// 目录变更后旧库存键必须继续可读，且不计入任何物资。
assert(valid({ ...archive, stock: { rice: 2, "retired-item": 3 } }));
assert(valid({ ...archive, stock: { otc: 2 } }));
assert(valid({ ...archive, p: { ...custom, medicineBoxes: { ors: 0, antihistamine: 2 } } }));
for (const medicineBoxes of [
  null,
  [],
  false,
  { unknown: 1 },
  { ors: -1 },
  { ors: 1.5 },
  { ors: "1" },
  { ors: 10000000 },
])
  assert(!valid({ ...archive, p: { ...custom, medicineBoxes } }));
assert(!catalog.some((i) => i.id === "otc"));
assert(!valid({ ...archive, stock: { rice: 2.5 } }));
assert(!valid({ ...archive, stock: { rice: -1 } }));
assert(!valid({ ...archive, stock: [] }));
assert(!valid({ p: { ...custom, days: -1 }, stock: {} }));
console.log("combined reserve and archive validation checked");

const mixed = calendar({ ...custom, kcal: 2500, weights: { rice: 1, flour: 1 } });
for (const dish of meals(mixed.at(100), 100).slice(1, 3)) {
  const ids = new Set(dish.ingredients.map(({ item }) => item.id));
  assert(ids.has("rice") && ids.has("flour"));
}
const noodles = calendar({ ...custom, weights: { "fdc-169742": 1 } });
const used = new Set(
  Array.from(noodles.entries()).flatMap(([j, parts]) =>
    meals(parts, j + 1).flatMap((meal) => meal.ingredients.map(({ item }) => item.id)),
  ),
);
assert(used.has("fdc-169742"));
assert(!used.has("pasta") && !used.has("macaroni"));

const pork = {
  id: "custom-" + "a".repeat(32),
  name: "冷冻猪肉",
  spec: "500 g",
  unit: "包",
  target: 5,
  frozen: true,
};
for (const bad of [
  [pork, pork],
  [pork, { ...pork, id: "custom-" + "b".repeat(32), name: " 冷冻猪肉 " }],
  [{ ...pork, name: catalog[0].name, spec: catalog[0].spec }],
  [{ ...pork, id: "rice" }],
  [{ ...pork, target: -1 }],
  [{ ...pork, unit: "" }],
  [{ ...pork, frozen: 2 }],
  [null],
]) {
  assert(!valid({ ...archive, p: { ...custom, custom: bad } }));
}
assert(
  valid({
    ...archive,
    p: { ...custom, custom: [pork, { ...pork, id: "custom-" + "b".repeat(32), spec: "1 kg" }] },
  }),
);
const household = { ...custom, custom: [pork], fresh: false };
assert(valid({ ...archive, p: household }));
for (const scene of [...scenes, "combined"]) {
  const plan = calculate(switchMode(household, scene));
  const meat = plan.active.find((i) => i.id === pork.id);
  assert.equal(plan.need(meat), 5);
  assert.equal(ledger(plan, { [pork.id]: 2 }).missing(meat), 3);
  assert.deepEqual(plan.n, nutrition(switchMode(custom, scene)));
  assert.deepEqual(plan.active.filter((i) => i.cat === "首周鲜食").map(plan.need), [2, 1, 7]);
}

for (const p of [standard, { ...standard, people: 4, days: 7 }, war]) {
  const { active, n } = calculate(p);
  n.forEach((v, j) => assert(Math.abs(nutrientSources(active, p, j).total - v) < 1e-6));
  const c = nutrientSources(active, p, 9);
  assert(c.rows.every((r, i) => i === 0 || (r.value ?? 0) <= (c.rows[i - 1].value ?? 0)));
  const unknown = nutrientSources([{ ...active.find((i) => i.nut), id: "unknown" }], p, 9);
  assert.equal(unknown.missing.length, 1);
  assert.equal(unknown.rows[0].value, null);
}

const portions = Object.fromEntries(catalog.filter((i) => i.nut).map((i) => [i.id, 0]));
const values = Array(24).fill(null);
values[0] = 200;
values[1] = 0;
const product = { ...pork, food: { grams: 500, daily: 55, values } };
const manual = { ...standard, days: 30, people: 2, portions, custom: [product] };
const restored = JSON.parse(JSON.stringify({ p: manual, stock: { [product.id]: 3 } }));
assert(valid(restored));
for (const bad of [
  { grams: 0 },
  { daily: -1 },
  { code: "unknown" },
  { values: [0] },
  { values: Array(24).fill(-1) },
]) {
  assert(
    !valid({
      ...archive,
      p: { ...manual, custom: [{ ...product, food: { ...product.food, ...bad } }] },
    }),
  );
}
for (const bad of [{ rice: -1 }, { rice: "10" }, { unknown: 0 }, []])
  assert(!valid({ ...archive, p: { ...manual, portions: bad } }));
for (const mode of [...scenes, "combined"]) {
  const p = switchMode(restored.p, mode);
  const plan = calculate(p);
  const i = plan.items.find((row) => row.id === product.id);
  assert.equal(plan.need(i), 7);
  assert.equal(ledger(plan, restored.stock).missing(i), 4);
  assert.equal(nutrientSources(plan.active, p, 1).missing.length, 0);
  assert.equal(nutrientSources(plan.active, p, 2).missing.length, 1);
  assert.equal(nutrientSources(plan.active, p, 0).total, 110);
  assert.equal(nutrition(p)[0], 110);
  const menu = calendar(p);
  assert.equal(menu.used(i, p.days), 3300);
  assert.equal(menu.active.length, 1);
  assert.equal(
    meals(menu.at(1), 1)
      .flatMap((m) => m.ingredients)
      .reduce((sum, r) => sum + r.g, 0),
    110,
  );
}
const proxy = { ...manual, custom: [{ ...product, food: { ...product.food, code: "169756" } }] };
const linked = calculate(proxy);
assert.equal(nutrientSources(linked.active, proxy, 1).total, 0);
assert(nutrientSources(linked.active, proxy, 2).total > 0);
const stocked = { ...manual, custom: [{ ...product, food: { grams: 500, daily: 0 } }] };
assert.equal(calendar(stocked).active.length, 0);
assert.equal(calculate(stocked).need(product), 5);
const unlabeled = {
  ...manual,
  custom: [{ ...product, food: { grams: 500, daily: 55 } }],
  portions: { ...portions, sardines: 13 },
};
const schedule = calendar(unlabeled);
assert.equal(nutrientSources(schedule.active, unlabeled, 0).missing.length, 1);
assert.equal(
  schedule.used(
    schedule.active.find((i) => i.id === product.id),
    unlabeled.days,
  ),
  3300,
);
assert.equal(
  schedule.used(
    schedule.active.find((i) => i.id === "sardines"),
    unlabeled.days,
  ),
  800,
);
assert(
  Array.from(schedule.entries())
    .flatMap(([, parts]) => parts)
    .filter((r) => r.item.id === "sardines")
    .every((r) => r.g % 100 === 0),
);
