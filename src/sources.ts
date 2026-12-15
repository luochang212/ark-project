import { references, foodCode } from "./ration";
import type { Item, Plan } from "./model";

export function per100(item: Item, index: number) {
  if (item.food)
    return (
      item.food.values?.[index] ??
      (item.food.code ? references.get(item.food.code)?.values[index] : null) ??
      null
    );
  if (index < 5 && item.nut) return (item.nut[index] * 100) / item.grams!;
  return references.get(foodCode(item.id))?.values[index] ?? null;
}
export function nutrientSources(items: Item[], p: Plan, index: number) {
  const rows = items
    .filter((i) => (i.nut || i.food) && i.qty(p) > 0)
    .map((item) => {
      const daily = item.qty(p) / p.people / p.days;
      const value = per100(item, index);
      return {
        item,
        grams: daily * item.grams!,
        value: value == null ? null : (value * daily * item.grams!) / 100,
      };
    });
  rows.sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  const total = rows.reduce((sum, r) => sum + (r.value ?? 0), 0);
  const missing = rows.filter((r) => r.value === null);
  return { rows, total, missing };
}
