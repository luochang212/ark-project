import assert from "node:assert/strict";
import {
  amount,
  catalog,
  defaults,
  groups,
  nutrition,
  scenes,
} from "./planner.ts";
assert.equal(new Set(catalog.map((i) => i.id)).size, catalog.length);
for (const item of catalog) {
  assert.equal(groups.slice(1).filter((g) => g.includes(item.cat)).length, 1);
  assert(item.note && item.name && item.spec);
}
let count = 0;
for (const scene of scenes)
  for (const level of [0, 1, 2])
    for (const days of [1, 3, 14, 184, 730])
      for (const people of [1, 4, 50])
        for (const kcal of [1800, defaults[scene], 3500]) {
          const p = { scene, level, days, people, kcal };
          const [energy, protein, fat, carbs, fiber] = nutrition(p);
          assert(
            Math.abs(energy - kcal) < 1e-5 &&
              fiber >= 25 &&
              protein > 0 &&
              fat > 0 &&
              carbs > 0,
          );
          for (const i of catalog) {
            const n = amount(i, p);
            assert(Number.isInteger(n) && n >= 0 && i.qty(p) >= 0, i.id);
            if (i.id === "water")
              assert.equal(
                n,
                Math.ceil((people * days * (scene === "heat" ? 6 : 4)) / 5),
              );
          }
          count++;
        }
console.log(catalog.length, "items,", count, "plans validated");
