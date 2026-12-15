import { per100 } from "./sources";
import { crackers, grain } from "./food.ts";
import { home } from "./home.ts";
import { rations, otherFood } from "./ration.ts";
import { bucketLiters, gear } from "./gear.ts";
import { validInputs, type FoodInfo, type Plan, type Item } from "./model.ts";

export const catalog = [
  ...rations.filter((i) => i.id === grain),
  crackers,
  ...rations.filter((i) => i.id !== grain),
  ...otherFood,
  ...gear,
  ...home,
];
export const scenes = ["cold", "heat", "plague", "war"] as const;
export const names = ["极寒", "极热", "瘟疫", "战争"];
export const levels = ["基础", "标准", "优渥"];
export const defaults = { cold: 2500, heat: 2100, plague: 2100, war: 2100, combined: 2500 };
export function newPlan(): Plan {
  return { scene: "cold", level: 1, people: 1, days: 180, kcal: defaults.cold };
}
export const modes = [...scenes, "combined"] as const;
export const modeNames = [...names, "综合"];
export const modeOf = (p: Plan) => (p.combined ? "combined" : p.scene);
export function switchMode(p: Plan, mode: (typeof modes)[number]): Plan {
  if (!modes.includes(mode)) throw new TypeError("unknown mode: " + mode);
  if (modeOf(p) === mode) return p;
  const targets = { ...p.targets, [modeOf(p)]: p.kcal };
  const kcal = targets[mode] ?? defaults[mode];
  delete targets[mode];
  return {
    ...p,
    targets,
    kcal,
    scene: mode === "combined" ? "cold" : mode,
    combined: mode === "combined",
  };
}
export function plannedPacks(food: FoodInfo, p: Pick<Plan, "days" | "people">) {
  return (food.daily * p.people * p.days) / food.grams;
}
export function requiredPacks(quantity: number, target = 0) {
  if (!Number.isFinite(quantity) || quantity < 0) throw new RangeError("包装用量无效");
  // 包装换算可能在整数边界出现浮点尾差。小于一包的正用量也要备一包。
  return Math.max(target, quantity > 0 ? Math.max(1, Math.ceil(quantity - 1e-9)) : 0);
}
export function shortfall(required: number, stock: number) {
  return Math.max(0, required - stock);
}
// 综合方案共用一份常规口粮，其他需求按情境取最大值。
export function amount(i: Item, p: Plan) {
  let quantity = i.qty(p);
  if (p.combined && !i.nut && !i.food) {
    for (const scene of scenes)
      quantity = Math.max(
        quantity,
        i.qty({ ...p, scene, combined: false, kcal: p.targets?.[scene] ?? defaults[scene] }),
      );
  }
  return requiredPacks(quantity, i.target);
}
export function nutrition(p: Plan, items: Item[] = itemsFor(p)) {
  const result = [0, 0, 0, 0, 0];
  for (const i of items) {
    if (!i.nut && !i.food) continue;
    const daily = i.qty(p) / (p.days * p.people);
    if (daily)
      for (let k = 0; k < 5; k++)
        result[k] += (i.nut?.[k] ?? ((per100(i, k) ?? 0) * i.grams!) / 100) * daily;
  }
  return result;
}
// Apportion 1,000 tenths of a percent by largest remainder. Label kcal can
// differ from generic 4/9/4 estimates and remain the basis of the meal budget.
export function macroPercent(n: number[]) {
  const energy = [4 * n[1], 9 * n[2], 4 * n[3]];
  const total = energy.reduce((a, b) => a + b, 0);
  if (!total) return [0, 0, 0];
  const exact = energy.map((v) => (1000 * v) / total);
  const units = exact.map(Math.floor);
  const remaining = 1000 - units.reduce((a, b) => a + b, 0);
  for (let j = 0; j < remaining; j++) {
    const residual = exact.map((v, i) => v - units[i]);
    units[residual.indexOf(Math.max(...residual))]++;
  }
  return units.map((v) => v / 10);
}
export function itemsFor(p: Plan): Item[] {
  return p.custom?.length
    ? [
        ...catalog,
        ...p.custom.map(({ id, name, spec, unit, target, frozen, food }) => ({
          id,
          name,
          spec,
          unit,
          cat: frozen ? "冷冻食品" : food ? "自定义食品" : "自定义",
          food,
          grams: food?.grams,
          target,
          qty: (plan: Plan) => (food ? plannedPacks(food, plan) : target),
          note: food
            ? "每人每天 " +
              food.daily +
              " g，采购按全期用量与家庭目标取较大值。" +
              (frozen ? "需持续冷冻。" : "")
            : (frozen ? "需持续冷冻，不抵扣常规口粮。" : "") +
              "全家共用固定目标，不随情境、人数或天数变化。可在居家盘点中点名称编辑或删除。",
        })),
      ]
    : catalog;
}
export function stockedItems(items: Item[], stock: Record<string, number>) {
  return items.filter((i) => stock[i.id] > 0);
}
// 人数和天数各自合法仍不足以保证整包数量可以精确表示。
export function safeQuantities(p: Plan) {
  return validInputs(p) && itemsFor(p).every((i) => Number.isSafeInteger(amount(i, p)));
}
export function calculate(p: Plan) {
  if (!validInputs(p) || !scenes.includes(p.scene)) throw new RangeError("方案参数无效");
  const items = itemsFor(p);
  const quantities = new Map<string, number>();
  for (const item of items) {
    const n = amount(item, p);
    if (quantities.has(item.id) || !Number.isSafeInteger(n) || n < 0)
      throw new RangeError("物资编号重复或需求异常：" + item.id);
    quantities.set(item.id, n);
  }
  const need = (i: Item) => quantities.get(i.id) ?? 0;
  return {
    p,
    need,
    items,
    active: items.filter(need),
    water: quantities.get("water")! * bucketLiters,
    n: nutrition(p, items),
  };
}
export function ledger(plan: ReturnType<typeof calculate>, stock: Record<string, number>) {
  const have = (i: Item) => stock[i.id] || 0;
  const missing = (i: Item) => shortfall(plan.need(i), have(i));
  return { have, missing, stock };
}
export const groups = [
  ["全部物资"],
  [
    "食品储备",
    "主食",
    "应急口粮",
    "蛋白质",
    "果蔬",
    "油脂调味",
    "零食",
    "首周鲜食",
    "冷冻食品",
    "自定义食品",
  ],
  ["饮用水", "饮水"],
  ["医疗急救", "医疗"],
  ["个人卫生", "卫生"],
  ["生存装备", "装备"],
  ["精神生活", "精神"],
  ["居家用品", "居家", "自定义"],
];
