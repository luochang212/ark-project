import type { Item, Plan } from "./model";
import { recipes, reserve, type Recipe } from "./data/food";
import { extrasData } from "./data/extras";
import { compileSupplies } from "./rules";
const balances = recipes.filter((r) => r.daily === "balance");
if (balances.length !== 1) throw Error("需且仅需一种补足热量的主食");
export const grain = balances[0].id;
export const pasta = recipes.find((r) => r.meal === "pasta")!.id;
export const mealRole = new Map(recipes.map((r) => [r.id, r.meal]));
export const wholeFoods = recipes.filter((r) => r.whole).map((r) => r.id);
function daily(row: Recipe, p: Plan): number {
  if (row.daily === "balance") {
    const supplied = recipes.reduce(
      (sum, r) => (r === row ? sum : sum + (daily(r, p) * r.nutrients[0]) / 100),
      0,
    );
    return (Math.max(0, p.kcal - supplied) * 100) / row.nutrients[0];
  }
  const mode = p.combined ? "combined" : p.scene;
  const rule = row.daily.find(
    (r) =>
      p.level >= (r.minLevel ?? 0) &&
      (!r.modes || r.modes.includes(mode)) &&
      !r.except?.includes(mode),
  );
  if (!rule) return 0;
  return rule.perKcal ? (rule.grams * p.kcal) / rule.perKcal : rule.grams;
}
export const reserveDays = (p: Plan) =>
  Math.min(
    p.days,
    reserve.modes.includes(p.combined ? "combined" : p.scene) ? reserve.extended : reserve.days,
  );
export const crackers: Item = {
  ...reserve.item,
  qty: (p) => (reserveDays(p) * p.people * p.kcal) / reserve.kcal,
};
export const food: Item[] = [
  ...recipes.map((row) => {
    const { nutrients, grams, id, name, cat, spec, unit, note, extra } = row;
    return {
      id,
      name,
      cat,
      spec,
      unit,
      note,
      extra,
      grams,
      nut: nutrients.map((n) => (n * grams) / 100),
      qty: (p: Plan) => (daily(row, p) * p.days * p.people) / grams,
    };
  }),
  ...compileSupplies(extrasData),
];
export const foodNotes: string[] = [
  "用干重或罐头可食重量估算。按目标热量同比调整谷物、豆类、坚果和油，奶粉、鱼和蔬果保留固定份量，其余热量由谷物组补齐，组内按能量占比轮换。鱼和番茄按整罐安排，具体日期见每日餐单。包装向上取整，多余部分留作周转。若删去巧克力或葡萄干，每少 100 kcal 需补约 28 g 干米。压缩饼干另计。",
  "按 WHO 一般成人膳食参考，蛋白质占能量的 10–15% 通常已足够，1,800 千卡方案因保留奶和鱼约 16%，脂肪约 15–30%，碳水约 45–75%。以 2,100 kcal 为例，按每克 4、9、4 kcal 换算约为 53–79、35–70、236–394 g。纤维至少 25 g，果蔬至少 400 g。核对脱水菜原料鲜重，复水量不能代表营养。",
  "以美国 NIH 参考值核查，19–50 岁成人每日钙 1,000 mg，普通成年男性、女性每日维 C 分别为 90、75 mg。储存和加热会损失维 C。按实物标签核查钙、铁、碘、维 A、D、B12 和叶酸，宏量估算不能证明长期营养齐全。",
  "采购前先试吃并排除过敏原。营养数值参考 USDA 同类食品和示例规格，实际按包装复核。选剩余保质期覆盖计划的批次，先到期先吃。罐头防冻避热，鼓包、渗漏、重度凹陷或喷液均丢弃，勿试味。",
];
export const foodSources: [string, string][] = [
  [
    "FDA · 面粉应充分加热",
    "https://www.fda.gov/food/buy-store-serve-safe-food/handling-flour-safely-what-you-need-know",
  ],
  ["WHO 健康膳食与营养目标", "https://www.who.int/news-room/fact-sheets/detail/healthy-diet"],
  ["USDA 食物成分数据库", "https://fdc.nal.usda.gov/download-datasets/"],
  ["NIH 维生素 C", "https://ods.od.nih.gov/factsheets/VitaminC-consumer/"],
  ["NIH 钙", "https://ods.od.nih.gov/factsheets/Calcium-Consumer/"],
  [
    "USDA 应急食品选择",
    "https://ask.fsis.usda.gov/article/What-foods-should-I-keep-in-my-house-for-emergencies",
  ],
  ["USDA 受损罐头安全", "https://ask.fsis.usda.gov/article/Is-food-in-damaged-cans-dangerous"],
];
