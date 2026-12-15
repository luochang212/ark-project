import { references, rations, validMix } from "./ration";
import { revisions, originalKeys, nutrientKeys, type Revision } from "./data/revisions";
import { catalog, itemsFor, scenes, modes, safeQuantities } from "./planner";
import { units } from "./nutrients";
import {
  bounds,
  within,
  integerIn,
  validInputs,
  medicineIds,
  type Plan,
  type Item,
  type CustomItem,
} from "./model";
export type Data = { version?: number; p: Plan; stock: Record<string, number> };

const text = (s: string, max: number) =>
  typeof s === "string" &&
  s.trim().length > 0 &&
  s.length <= max &&
  !/^[=+@-]/.test(s.trim()) &&
  !/[\r\n\t]/.test(s);

export function validCustom(item: CustomItem) {
  return (
    !!item &&
    (item.food === undefined ||
      (!!item.food &&
        within(item.food.grams, bounds.grams) &&
        within(item.food.daily, bounds.daily) &&
        (item.food.code === undefined || references.has(item.food.code)) &&
        (item.food.values === undefined ||
          (Array.isArray(item.food.values) &&
            item.food.values.length === units.length &&
            item.food.values.every((v) => v === null || within(v, bounds.nutrient)))))) &&
    (item.frozen === undefined || typeof item.frozen === "boolean") &&
    typeof item.id === "string" &&
    /^custom-[a-f0-9]{32}$/.test(item.id) &&
    text(item.name, 40) &&
    text(item.spec, 60) &&
    text(item.unit, 6) &&
    integerIn(item.target, bounds.target)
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
export function validCurrent(data: Data) {
  const { p, stock } = data;
  return (
    p &&
    validMix(p) &&
    (p.portions === undefined ||
      (!!p.portions &&
        typeof p.portions === "object" &&
        !Array.isArray(p.portions) &&
        Object.entries(p.portions).every(
          ([id, g]) => rations.some((i) => i.id === id) && within(g, bounds.daily),
        ))) &&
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
          ([k, v]) => modes.some((mode) => mode === k) && integerIn(v, bounds.kcal),
        ))) &&
    (p.medicineBoxes === undefined ||
      (p.medicineBoxes !== null &&
        typeof p.medicineBoxes === "object" &&
        !Array.isArray(p.medicineBoxes) &&
        Object.entries(p.medicineBoxes).every(
          ([id, n]) => medicineIds.some((key) => key === id) && integerIn(n, bounds.target),
        ))) &&
    validInputs(p) &&
    (p.fresh === undefined || typeof p.fresh === "boolean") &&
    stock &&
    typeof stock === "object" &&
    !Array.isArray(stock) &&
    Object.entries(stock).every(
      // Retired or renamed ids stay in the save without being credited, so a catalog
      // change never turns an existing save into an unreadable one.
      ([, n]) => integerIn(n, bounds.stock),
    ) &&
    safeQuantities(p)
  );
}

export const schemaVersion = 2;
function signature(item: Item) {
  return JSON.stringify([item.unit, item.spec, item.grams ?? null]);
}
function packaging({ p, stock }: Data) {
  return Object.fromEntries(
    itemsFor(p)
      .filter((i) => stock[i.id] > 0)
      .map((i) => [i.id, signature(i)]),
  );
}
export function snapshot({ p, stock }: Data) {
  return {
    version: schemaVersion,
    revision: revisions.length,
    nutrients: nutrientKeys,
    packages: packaging({ p, stock }),
    p,
    stock,
  };
}
function requireSafe(condition: unknown): asserts condition {
  if (!condition) throw Error("存档无法安全转换");
}
function convert(n: number, oldSize = 1, newSize = 1) {
  requireSafe(
    integerIn(n, bounds.stock) &&
      Number.isSafeInteger(oldSize) &&
      oldSize > 0 &&
      Number.isSafeInteger(newSize) &&
      newSize > 0,
  );
  const totalUnits = BigInt(n) * BigInt(oldSize);
  requireSafe(totalUnits % BigInt(newSize) === 0n);
  const converted = Number(totalUnits / BigInt(newSize));
  requireSafe(integerIn(converted, bounds.stock));
  return converted;
}
export function applyRevision(data: Data, change: Revision) {
  const { stock, p } = data;
  for (const { from, to, oldSize, newSize } of change.items ?? []) {
    requireSafe([from, to].every((key) => /^[a-z0-9-]+$/.test(key)));
    if (Object.hasOwn(stock, from)) {
      const n = convert(stock[from], oldSize, newSize);
      delete stock[from];
      const existing = Object.hasOwn(stock, to) ? stock[to] : 0;
      requireSafe(integerIn(existing, bounds.stock) && integerIn(n + existing, bounds.stock));
      stock[to] = n + existing;
    }
    for (const map of [p.weights, p.portions, p.medicineBoxes] as (
      | Record<string, number>
      | undefined
    )[]) {
      if (!map || !Object.hasOwn(map, from)) continue;
      requireSafe(from === to || !Object.hasOwn(map, to));
      const n = map[from];
      delete map[from];
      map[to] = map === p.medicineBoxes ? convert(n, oldSize, newSize) : n;
    }
    for (const list of [p.excluded, p.locks]) {
      if (list) for (const [k, id] of list.entries()) if (id === from) list[k] = to;
    }
  }
  for (const c of p.custom ?? []) {
    const code = c.food?.code;
    if (c.food && code && change.references && Object.hasOwn(change.references, code))
      c.food.code = change.references[code];
  }
}
type Serialized = Data & {
  revision?: number;
  nutrients?: string[];
  packages?: Record<string, string>;
};
// 读取时在副本上逐版迁移，转换失败不会修改原始快照。
export function decode(input: unknown): Data {
  const raw = structuredClone(input) as Serialized;
  requireSafe(raw && raw.p && raw.stock);
  const legacy = raw.version === undefined || raw.version === 1;
  requireSafe(legacy || raw.version === schemaVersion);
  const revision = legacy ? 0 : raw.revision;
  requireSafe(
    typeof revision === "number" && integerIn(revision, { min: 0, max: revisions.length }),
  );
  const keys = legacy ? originalKeys : raw.nutrients;
  requireSafe(
    Array.isArray(keys) &&
      keys.every((k) => typeof k === "string" && k.length > 0) &&
      new Set(keys).size === keys.length,
  );
  for (const c of raw.p.custom ?? []) {
    const values = c.food?.values;
    if (!c.food || values === undefined) continue;
    requireSafe(Array.isArray(values) && values.length === keys.length);
    const indexed = new Map(keys.map((key, k) => [key, values[k]]));
    for (const [key, v] of indexed)
      requireSafe(v === null || (nutrientKeys.includes(key) && within(v, bounds.nutrient)));
    c.food.values = nutrientKeys.map((k) => indexed.get(k) ?? null);
  }
  const changed = new Set<string>();
  for (const change of revisions.slice(revision)) {
    applyRevision(raw, change);
    for (const row of change.items ?? []) changed.add(row.to);
  }
  const data = { p: raw.p, stock: raw.stock };
  requireSafe(validCurrent(data));
  if (!legacy) {
    requireSafe(raw.packages && typeof raw.packages === "object" && !Array.isArray(raw.packages));
    for (const [id, sig] of Object.entries(packaging(data)))
      requireSafe(changed.has(id) || raw.packages[id] === sig);
  }
  return data;
}
export function valid(data: Data) {
  try {
    decode(data);
    return true;
  } catch {
    return false;
  }
}
