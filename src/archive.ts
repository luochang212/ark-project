import { validMix } from "./ration";
import { catalog, scenes, modes } from "./planner";
import { medicineIds, type Plan, type CustomItem } from "./model";
export type Data = { version?: number; p: Plan; stock: Record<string, number> };
const range = (x: number, min: number, max: number) => Number.isInteger(x) && x >= min && x <= max;
const text = (s: string, max: number) =>
  typeof s === "string" &&
  s.trim().length > 0 &&
  s.length <= max &&
  !/^[=+@-]/.test(s.trim()) &&
  !/[\r\n\t]/.test(s);
export function validCustom(item: CustomItem) {
  return (
    !!item &&
    (item.frozen === undefined || typeof item.frozen === "boolean") &&
    typeof item.id === "string" &&
    /^custom-[a-f0-9]{32}$/.test(item.id) &&
    text(item.name, 40) &&
    text(item.spec, 60) &&
    text(item.unit, 6) &&
    range(item.target, 0, 9999999)
  );
}
export function productKey({ name, spec }: Pick<CustomItem, "name" | "spec">) {
  return JSON.stringify([name.trim(), spec.trim()]);
}
function distinctProducts(items: CustomItem[]) {
  const keys = new Set(catalog.map(productKey));
  for (const item of items) {
    const key = productKey(item);
    if (keys.has(key)) return false;
    keys.add(key);
  }
  return true;
}
export function valid(data: Data) {
  // Accept legacy unversioned saves, but never silently downgrade a newer schema.
  if (!data || (data.version !== undefined && data.version !== 1)) return false;
  const { p, stock } = data;
  return (
    p &&
    validMix(p) &&
    (p.custom === undefined ||
      (Array.isArray(p.custom) &&
        p.custom.every(validCustom) &&
        distinctProducts(p.custom) &&
        new Set(p.custom.map((i) => i.id)).size === p.custom.length)) &&
    scenes.includes(p.scene) &&
    (p.combined === undefined || typeof p.combined === "boolean") &&
    (!p.combined || p.scene === "cold") &&
    (p.targets === undefined ||
      (p.targets &&
        typeof p.targets === "object" &&
        !Array.isArray(p.targets) &&
        Object.entries(p.targets).every(
          ([k, v]) => modes.some((mode) => mode === k) && range(v, 1800, 3500),
        ))) &&
    (p.medicineBoxes === undefined ||
      (p.medicineBoxes !== null &&
        typeof p.medicineBoxes === "object" &&
        !Array.isArray(p.medicineBoxes) &&
        Object.entries(p.medicineBoxes).every(
          ([id, n]) => medicineIds.some((key) => key === id) && range(n, 0, 9999999),
        ))) &&
    range(p.people, 1, 50) &&
    range(p.days, 1, 730) &&
    range(p.level, 0, 2) &&
    range(p.kcal, 1800, 3500) &&
    (p.fresh === undefined || typeof p.fresh === "boolean") &&
    stock &&
    typeof stock === "object" &&
    !Array.isArray(stock) &&
    Object.entries(stock).every(
      // Retired or renamed ids stay in the save without being credited, so a catalog
      // change never turns an existing save into an unreadable one.
      ([, n]) => range(n, 0, 9999999),
    )
  );
}
