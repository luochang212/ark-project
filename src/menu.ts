import type { Plan, Item } from "./model.ts";
import { baseEnergy, families, familyOf, gramsFor, rations } from "./ration.ts";

export type Ingredient = { item: Item; g: number };
export type Meal = { ingredients: Ingredient[] };
export const family = (item: Item) => familyOf[item.id] ?? item.id;
export function nutrients(parts: Ingredient[]) {
  return Array.from({ length: 5 }, (_, k) =>
    parts.reduce((sum, { item, g }) => sum + (item.nut![k] * g) / item.grams!, 0),
  );
}
// Permute days before cutting the cumulative energy budget into food shares.
// This spaces out alternatives without forcing tiny portions of every food into each meal.
export function calendar(p: Plan) {
  const days: Ingredient[][] = Array.from({ length: p.days }, () => []);
  const active = rations.filter((i) => i.qty(p) > 0);
  const totals: Record<string, number[]> = {};
  for (const i of active) totals[i.id] = [0];
  const bases = [...new Set(active.map(family))].filter((id) => id !== "pasta" && id !== "rice");
  bases.push("pasta", "rice");
  const grainBudget = days.map(
    (_, j) =>
      baseEnergy("rice", { ...p, days: j + 1 }) -
      baseEnergy("rice", { ...p, days: j }) +
      baseEnergy("pasta", p) / p.days,
  );
  let pastaRemaining = baseEnergy("pasta", p);
  for (const [j, base] of bases.entries()) {
    const items = active.filter((i) => family(i) === base);
    const order = Array.from({ length: p.days }, (_, d) => d);
    if (families[base]) {
      const stride = 0.61803398875 + j * 0.071;
      order.sort((a, b) => ((a * stride) % 1) - ((b * stride) % 1));
    }
    const before = (d: number) => baseEnergy(base, { ...p, days: d });
    const left = items.map((i) => (gramsFor(i, p) * i.nut![0]) / i.grams!);
    let cursor = 0;
    for (const day of order) {
      let remaining = before(day + 1) - before(day);
      if (base === "pasta") {
        const sides = splitSides(days[day]);
        const lunch = nutrients(sides.bowl)[0],
          dinner = nutrients(sides.noodle)[0];
        remaining = Math.min(pastaRemaining, (grainBudget[day] + lunch - dinner) / 2);
        grainBudget[day] -= remaining;
        pastaRemaining -= remaining;
      }
      if (base === "rice") remaining = grainBudget[day];
      while (remaining > 1e-7 && cursor < items.length) {
        const item = items[cursor];
        const used = Math.min(remaining, left[cursor]);
        if (used > 1e-7) days[day].push({ item, g: (used * item.grams!) / item.nut![0] });
        remaining -= used;
        left[cursor] -= used;
        if (left[cursor] < 1e-7) cursor++;
      }
    }
  }
  for (const parts of days) {
    for (const i of active) {
      const values = totals[i.id];
      values.push(values.at(-1)! + (parts.find((row) => row.item === i)?.g ?? 0));
    }
  }
  return { days, totals, active };
}
function splitSides(parts: Ingredient[]) {
  const fish = parts.some(({ item }) => family(item) === "sardines");
  const morning: Ingredient[] = [],
    bowl: Ingredient[] = [],
    noodle: Ingredient[] = [],
    snack: Ingredient[] = [];
  for (const row of parts) {
    const id = family(row.item);
    if (id === "milk" || id === "oats" || id === "raisins") morning.push(row);
    else if (id === "nuts" || id === "cocoa" || id === "fruit") snack.push(row);
    else if (id === "rice") continue;
    else if (id === "sardines") bowl.push(row);
    else if (id === "pasta" || id === "tomato") noodle.push(row);
    else if (id === "lentils" && fish) noodle.push(row);
    else {
      bowl.push({ ...row, g: row.g * 0.55 });
      noodle.push({ ...row, g: row.g * 0.45 });
    }
  }
  return { morning, bowl, noodle, snack };
}
export function meals(parts: Ingredient[], day: number): Meal[] {
  const { morning, bowl, noodle, snack } = splitSides(parts);
  const reverse = day % 2 === 0;
  const grains = parts.filter((row) => family(row.item) === "rice");
  const total = nutrients(grains)[0];
  const share = Math.max(
    0,
    Math.min(1, (total + nutrients(noodle)[0] - nutrients(bowl)[0]) / (2 * total)),
  );
  for (const row of grains) {
    if (share > 1e-7) bowl.push({ ...row, g: row.g * share });
    if (share < 1 - 1e-7) noodle.push({ ...row, g: row.g * (1 - share) });
  }
  return [morning, reverse ? noodle : bowl, reverse ? bowl : noodle, snack].map((ingredients) => ({
    ingredients,
  }));
}
