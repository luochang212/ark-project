import { crackers } from "./food.ts";
import { home } from "./home.ts";
import { rations, otherFood } from "./ration.ts";
import { bucketLiters, gear } from "./gear.ts";
import type { Plan, Item } from "./model.ts";
export const defaultDays = 180;
export const catalog = [
  ...rations.filter((i) => i.id === "rice"),
  crackers,
  ...rations.filter((i) => i.id !== "rice"),
  ...otherFood,
  ...gear,
  ...home,
];
export const scenes = ["cold", "heat", "plague", "war"] as const;
export const names = ["极寒", "极热", "瘟疫", "战争"];
export const levels = ["基础", "标准", "优渥"];
export const defaults = { cold: 2500, heat: 2100, plague: 2100, war: 2100, combined: 2500 };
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
// 综合方案的非食品逐项取最高需求，每个情境按自己的热量目标计算。
export const amount = (i: Item, p: Plan) =>
  Math.ceil(
    (p.combined && !i.nut
      ? Math.max(
          i.qty(p),
          ...scenes.map((scene) =>
            i.qty({ ...p, scene, combined: false, kcal: p.targets?.[scene] ?? defaults[scene] }),
          ),
        )
      : i.qty(p)) - 1e-9,
  ) || 0;
export function nutrition(p: Plan) {
  const result = [0, 0, 0, 0, 0];
  for (const i of rations) {
    const daily = i.qty(p) / (p.days * p.people);
    if (daily) for (let k = 0; k < 5; k++) result[k] += i.nut![k] * daily;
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
        ...p.custom.map(({ id, name, spec, unit, target, frozen }) => ({
          id,
          name,
          spec,
          unit,
          cat: frozen ? "冷冻食品" : "自定义",
          qty: () => target,
          note:
            (frozen ? "需持续冷冻，不抵扣常规口粮。" : "") +
            "全家共用固定目标，不随情境、人数或天数变化。可在居家盘点中点名称编辑或删除。",
        })),
      ]
    : catalog;
}
export function stockedItems(items: Item[], stock: Record<string, number>) {
  return items.filter((i) => stock[i.id] > 0);
}
export function calculate(p: Plan) {
  const items = itemsFor(p);
  const quantities = new Map(items.map((i) => [i.id, amount(i, p)]));
  const need = (i: Item) => quantities.get(i.id) ?? 0;
  return {
    p,
    need,
    items,
    active: items.filter(need),
    water: quantities.get("water")! * bucketLiters,
    n: nutrition(p),
  };
}
export function ledger(plan: ReturnType<typeof calculate>, stock: Record<string, number>) {
  const have = (i: Item) => stock[i.id] || 0;
  const missing = (i: Item) => Math.max(0, plan.need(i) - have(i));
  return { have, missing, stock };
}
export const groups = [
  ["全部物资"],
  ["食品储备", "主食", "应急口粮", "蛋白质", "果蔬", "油脂调味", "零食", "首周鲜食", "冷冻食品"],
  ["饮用水", "饮水"],
  ["医疗急救", "医疗"],
  ["个人卫生", "卫生"],
  ["生存装备", "装备"],
  ["精神生活", "精神"],
  ["居家用品", "居家", "自定义"],
];
