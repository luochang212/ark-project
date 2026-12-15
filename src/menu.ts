import { grain, pasta, mealRole } from "./food";
import { itemsFor, safeQuantities } from "./planner";
import { per100 } from "./sources";

import type { Plan, Item } from "./model.ts";
import { baseEnergy, families, familyOf, gramsFor, rations, cans, shares } from "./ration.ts";

export type Ingredient = { item: Item; g: number };
export type Meal = { ingredients: Ingredient[] };
export const family = (item: Item) => familyOf[item.id] ?? item.id;
export function nutrients(parts: Ingredient[]) {
  return Array.from({ length: 5 }, (_, k) =>
    parts.reduce((sum, { item, g }) => sum + ((per100(item, k) ?? 0) * g) / 100, 0),
  );
}
// 按自然周分配组内份额。整罐按从第一天开始的累计舍入差分，跨周不重置。
function recommendedDays(p: Plan, start: number) {
  const length = Math.min(7, p.days - start);
  const days: Ingredient[][] = Array.from({ length }, () => []);
  const local = { ...p, days: length, portions: undefined };
  const energy = (base: string, n: number) => baseEnergy(base, { ...local, days: n }, start);
  const active = rations.filter((i) => i.qty({ ...p, portions: undefined }) > 0);
  const bases = [...new Set(active.map(family))].filter((id) => id !== pasta && id !== grain);
  bases.push(pasta, grain);
  const grainBudget = days.map(
    (_, j) => energy(grain, j + 1) - energy(grain, j) + energy(pasta, 1),
  );
  let pastaRemaining = energy(pasta, length);
  for (const [j, base] of bases.entries()) {
    const items = active.filter((i) => family(i) === base);
    const order = Array.from({ length }, (_, d) => d);
    if (families[base]) {
      const stride = 0.61803398875 + j * 0.071;
      order.sort((a, b) => ((a * stride) % 1) - ((b * stride) % 1));
    }
    const before = (d: number) => energy(base, d);
    const weights = families[base] ? shares(p, base) : { [base]: 1 };
    const left = items.map((i) => before(length) * weights[i.id]);
    let cursor = 0;
    for (const day of order) {
      let remaining = before(day + 1) - before(day);
      if (base === pasta) {
        const sides = splitSides(days[day]);
        const lunch = nutrients(sides.bowl)[0],
          dinner = nutrients(sides.noodle)[0];
        remaining = Math.min(pastaRemaining, (grainBudget[day] + lunch - dinner) / 2);
        grainBudget[day] -= remaining;
        pastaRemaining -= remaining;
      }
      if (base === grain) remaining = grainBudget[day];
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
  return days;
}
export function calendar(p: Plan) {
  if (!safeQuantities(p)) throw new RangeError("餐单参数无效");
  const active = itemsFor(p).filter((i) => (i.nut || i.food) && i.qty(p) > 0);
  const manual = active.filter((i) => i.food || p.portions?.[i.id] !== undefined);
  let cachedStart = -1;
  let cache: Ingredient[][] = [];
  const check = (d: number) => {
    if (!Number.isSafeInteger(d) || d < 0 || d > p.days) throw new RangeError("日期超出方案");
  };
  function manualPacks(item: Item, d: number) {
    const count = item.qty(p);
    return Math.round((count * d) / p.days);
  }
  function at(day: number) {
    check(day);
    if (!day) throw new RangeError("日期从第一天开始");
    const start = day - 1 - ((day - 1) % 7);
    if (start !== cachedStart) {
      cache = recommendedDays(p, start).map((rows, j) => {
        const parts = rows.filter((r) => p.portions?.[r.item.id] === undefined);
        for (const item of manual) {
          const d = start + j;
          const g = cans.includes(item.id)
            ? (manualPacks(item, d + 1) - manualPacks(item, d)) * item.grams!
            : gramsFor(item, p) / p.days;
          if (g > 0) parts.push({ item, g });
        }
        return parts;
      });
      cachedStart = start;
    }
    return cache[day - start - 1];
  }
  function used(item: Item, day: number) {
    check(day);
    if (day === 0) return 0;
    if (day === p.days) return gramsFor(item, p);
    if (item.food || p.portions?.[item.id] !== undefined)
      return cans.includes(item.id)
        ? manualPacks(item, day) * item.grams!
        : (gramsFor(item, p) / p.days) * day;
    const start = day - (day % 7);
    let g = gramsFor(item, { ...p, days: start });
    for (let n = start; n < day; n++) g += at(n + 1).find((r) => r.item.id === item.id)?.g ?? 0;
    return g;
  }
  function first(test: (d: number) => boolean, from = 1) {
    if (from > p.days || !test(p.days)) return null;
    let lo = from,
      hi = p.days;
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      if (test(mid)) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  }
  function next(item: Item, after = 0) {
    if (after < p.days && at(after + 1).some((row) => row.item.id === item.id)) return after + 1;
    const g = used(item, after);
    return first((d) => used(item, d) > g + 1e-7, after + 1);
  }
  function shortage(stock: Record<string, number>) {
    return first((d) => active.some((i) => used(i, d) - (stock[i.id] ?? 0) * i.grams! > 1e-6));
  }
  function* entries(): Generator<[number, Ingredient[]]> {
    for (let n = 0; n < p.days; n++) yield [n, at(n + 1)];
  }
  return { active, at, used, next, shortage, entries };
}
function splitSides(parts: Ingredient[]) {
  const fish = parts.some(({ item }) => mealRole.get(family(item)) === "bowl");
  const morning: Ingredient[] = [],
    bowl: Ingredient[] = [],
    noodle: Ingredient[] = [],
    snack: Ingredient[] = [];
  for (const row of parts) {
    const id = mealRole.get(family(row.item));
    if (id === "morning") morning.push(row);
    else if (id === "snack") snack.push(row);
    else if (id === "grain") continue;
    else if (id === "bowl") bowl.push(row);
    else if (id === "pasta" || id === "noodle") noodle.push(row);
    else if (id === "pulse" && fish) noodle.push(row);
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
  const grains = parts.filter((row) => family(row.item) === grain);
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
