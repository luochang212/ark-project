import { choices as configured, portion, hints, presets, extraCodes } from "./data/alternatives";
export { extraCodes } from "./data/alternatives";
const choices = structuredClone(configured);
import type { Item, Plan } from "./model.ts";
import { food, grain, wholeFoods } from "./food.ts";
import { nutrientRefs, nutrientMap } from "./nutrients.ts";

export const foodCode = (id: string) => (id.startsWith("fdc-") ? id.slice(4) : nutrientMap[id]);
export const references = new Map(nutrientRefs.map((row) => [row.code, row]));
export const families: Record<string, string[]> = {};
const recipes = food.filter((i) => i.nut);
const options: Item[] = [];
for (const [base, codes] of Object.entries(extraCodes)) {
  for (const code of codes) {
    const ref = references.get(code);
    if (ref) choices[base]["fdc-" + code] = ref.name;
  }
}
for (const [base, items] of Object.entries(choices)) {
  const template = recipes.find((i) => i.id === base)!;
  families[base] = [base];
  for (const [id, name] of Object.entries(items)) {
    const ref = references.get(foodCode(id));
    // Substitution weighs equal energy across all five macros, so candidates with a
    // missing macro (e.g. fdc-168906 buckwheat noodles) are skipped on purpose.
    if (!ref || !ref.values[0] || ref.values.slice(0, 5).some((n) => n === null)) continue;
    const grams = portion[base];
    families[base].push(id);
    options.push({
      id,
      name,
      cat: template.cat,
      extra: template.extra,
      unit: template.unit,
      grams,
      spec: base === "canola" ? template.spec : grams + " g",
      note: hints[base] + " 营养按「" + ref.name + "」估算。",
      nut: ref.values.slice(0, 5).map((n) => (n! * grams) / 100),
      qty: () => 0,
    });
  }
}
export function shares(p: Plan, base: string): Record<string, number> {
  const defaults = presets[p.level];
  const ids = families[base];
  const custom = ids.some((id) => p.weights?.[id] !== undefined);
  const allowed = ids.filter((id) => !p.excluded?.includes(id));
  const weights = ids.map((id) =>
    !allowed.includes(id)
      ? 0
      : custom
        ? (p.weights?.[id] ?? 0)
        : (defaults[id] ?? (id === base ? 100 : 0)),
  );
  const total = weights.reduce((x, y) => x + y, 0);
  return Object.fromEntries(
    ids.map((id, j) => [id, total ? weights[j] / total : Number(id === allowed[0])]),
  );
}
export const familyOf = Object.fromEntries(
  Object.entries(families).flatMap(([base, ids]) => ids.map((id) => [id, base])),
);
const raw = Object.fromEntries(recipes.map((i) => [i.id, i]));
export const cans = wholeFoods;
// Round only items consumed as whole cans. Rebalance each day's difference in grain energy.
export function baseEnergy(base: string, p: Plan, start = 0) {
  const canCount = (f: Item) =>
    Math.round(f.qty({ ...p, days: start + p.days })) - Math.round(f.qty({ ...p, days: start }));
  const i = raw[base];
  const energy = i.nut![0];
  if (cans.includes(base)) return canCount(i) * energy;
  if (base !== grain) return i.qty(p) * energy;
  return (
    i.qty(p) * energy +
    cans.reduce((sum, id) => {
      const f = raw[id],
        q = f.qty(p);
      return sum + (q - canCount(f)) * f.nut![0];
    }, 0)
  );
}
export const rations: Item[] = [...recipes, ...options].map((i) => {
  const base = familyOf[i.id] ?? i.id;
  const qty = (p: Plan) => {
    const daily = p.portions?.[i.id];
    if (daily !== undefined) {
      const packs = (daily * p.people * p.days) / i.grams!;
      return cans.includes(i.id) ? Math.round(packs) : packs;
    }
    return (baseEnergy(base, p) * (families[base] ? shares(p, base)[i.id] : 1)) / i.nut![0];
  };
  return Object.assign({}, i, { qty });
});
export const rationIndex = Object.fromEntries(rations.map((i) => [i.id, i]));
export const otherFood = food.filter((i) => !i.nut);
export const gramsFor = (i: Item, p: Plan) => i.qty(p) * i.grams!;
export const macros = ["热量", "蛋白质", "脂肪", "碳水", "纤维"];
export function validMix(p: Plan) {
  const ids = new Set(Object.values(families).flat());
  return (
    (p.combined === undefined || typeof p.combined === "boolean") &&
    (p.weights === undefined ||
      (!!p.weights &&
        typeof p.weights === "object" &&
        !Array.isArray(p.weights) &&
        Object.entries(p.weights).every(
          ([id, w]) => ids.has(id) && Number.isInteger(w) && w >= 0 && w <= 100,
        ))) &&
    (p.excluded === undefined ||
      (Array.isArray(p.excluded) &&
        p.excluded.every((id) => ids.has(id)) &&
        Object.values(families).every((group) => group.some((id) => !p.excluded!.includes(id))))) &&
    (p.locks === undefined ||
      (Array.isArray(p.locks) && p.locks.every((id) => Object.hasOwn(families, id)))) &&
    (p.limits === undefined ||
      (Array.isArray(p.limits) &&
        p.limits.length === 4 &&
        p.limits.every((n) => Number.isFinite(n) && n >= 0 && n <= 99999999)))
  );
}
