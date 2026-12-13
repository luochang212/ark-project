import { home } from "./home.ts";
import { food } from "./food.ts";
import { gear } from "./gear.ts";
import type { Plan, Item } from "./model.ts";
export const catalog = [...food, ...gear, ...home];
export const scenes = ["cold", "heat", "plague", "war"] as const;
export const names = ["极寒", "极热", "瘟疫", "战争"];
export const levels = ["基础", "标准", "优渥"];
export const defaults = { cold: 2500, heat: 2100, plague: 2100, war: 2100 };
export const amount = (i: Item, p: Plan) => Math.ceil(i.qty(p) - 1e-9) || 0;
export function nutrition(p: Plan) {
  return Array.from(
    { length: 5 },
    (_, k) => catalog.reduce((s, i) => s + (i.nut?.[k] ?? 0) * i.qty(p), 0) / p.days / p.people,
  );
}
export const groups = [
  ["全部物资"],
  ["食品储备", "主食", "蛋白质", "果蔬", "油脂调味", "零食", "首周鲜食"],
  ["饮用水", "饮水"],
  ["医疗急救", "医疗"],
  ["个人卫生", "卫生"],
  ["生存装备", "装备"],
  ["精神生活", "精神"],
  ["居家用品", "居家"],
];
