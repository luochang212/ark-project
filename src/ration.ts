import type { Item, Plan } from "./model.ts";
import { food } from "./food.ts";
import { nutrientRefs, nutrientMap } from "./nutrients.ts";

const choices: Record<string, Record<string, string>> = {
  rice: {
    millet: "小米",
    buckwheat: "荞麦米",
    barley: "珍珠大麦",
    cornmeal: "玉米粉",
    quinoa: "藜麦",
    flour: "小麦粉",
  },
  pasta: { spaghetti: "干意大利直面", macaroni: "干通心粉", noodles: "干鸡蛋面" },
  lentils: { peas: "干豌豆", chickpeas: "干鹰嘴豆" },
  nuts: { almonds: "扁桃仁", walnuts: "核桃仁", peanuts: "花生仁" },
  canola: { olive: "橄榄油", sunflower: "葵花籽油" },
  raisins: { apricot: "杏干", dates: "椰枣干", prune: "西梅干" },
};
export const extraCodes: Record<string, string[]> = {
  rice: ["169703", "169716", "170682", "170688", "169699", "168883", "169726"],
  pasta: ["169742", "168906", "168908", "174258"],
  lentils: ["172420", "173727", "174256", "173758"],
  nuts: ["170571", "170583", "170179", "170183", "170185", "170591", "170563", "170557"],
  canola: ["171013", "171028", "171029", "171410", "171411", "171027", "172338"],
  raisins: ["171691", "169121", "169934", "174665", "173945", "168164"],
};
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
const portion: Record<string, number> = {
  rice: 500,
  pasta: 500,
  lentils: 500,
  nuts: 250,
  canola: 460,
  raisins: 250,
};
const hints: Record<string, string> = {
  rice: "按包装要求用安全水充分煮熟。面粉类先调糊或和面再彻底加热，勿生食。",
  pasta: "用安全水按包装说明煮熟，核对小麦、蛋类等过敏原。",
  lentils: "按包装要求浸泡并彻底煮熟，提前核对用水量和燃料。",
  nuts: "选无盐可直接食用的小包装，核对过敏原，防潮避热。",
  canola: "密封避光，开封后及时使用。根据产品标签选择加热方式。",
  raisins: "选无额外加糖的果干，开袋后防潮，随餐食用。",
};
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
const standard: Record<string, number> = {
  rice: 70,
  millet: 15,
  buckwheat: 15,
  lentils: 75,
  peas: 25,
  nuts: 70,
  walnuts: 30,
  pasta: 70,
  macaroni: 30,
  raisins: 70,
  dates: 30,
};
// Shares are energy weights. Explicit user choices override these tier defaults.
const generous: Record<string, number> = {
  rice: 40,
  millet: 15,
  buckwheat: 15,
  quinoa: 15,
  barley: 15,
  pasta: 40,
  macaroni: 30,
  spaghetti: 30,
  lentils: 50,
  peas: 25,
  chickpeas: 25,
  nuts: 40,
  walnuts: 30,
  almonds: 30,
  canola: 65,
  olive: 35,
  raisins: 40,
  dates: 30,
  apricot: 30,
};
const presets: Record<string, number>[] = [{}, standard, generous];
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
const cans = ["sardines", "tomato"];
// Round only items consumed as whole cans. Rebalance each day's difference in grain energy.
export function baseEnergy(base: string, p: Plan) {
  const i = raw[base];
  const energy = i.nut![0];
  if (cans.includes(base)) return Math.round(i.qty(p)) * energy;
  if (base !== "rice") return i.qty(p) * energy;
  return (
    i.qty(p) * energy +
    cans.reduce((sum, id) => {
      const f = raw[id],
        q = f.qty(p);
      return sum + (q - Math.round(q)) * f.nut![0];
    }, 0)
  );
}
export const rations: Item[] = [...recipes, ...options].map((i) => {
  const base = familyOf[i.id] ?? i.id;
  const qty = (p: Plan) =>
    (baseEnergy(base, p) * (families[base] ? shares(p, base)[i.id] : 1)) / i.nut![0];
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
