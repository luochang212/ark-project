// 天数只受整数表示能力约束，派生用量另做数值安全校验。
export const bounds = {
  people: { min: 1, max: 50 },
  days: { min: 1, max: Number.MAX_SAFE_INTEGER },
  kcal: { min: 1800, max: 3500 },
  target: { min: 0, max: 9_999_999 },
  stock: { min: 0, max: Number.MAX_SAFE_INTEGER },
  grams: { min: 0.1, max: 1_000_000 },
  daily: { min: 0, max: 100_000 },
  nutrient: { min: 0, max: 1e9 },
} as const;
export function within(n: number, limit: { min: number; max: number }) {
  return Number.isFinite(n) && n >= limit.min && n <= limit.max;
}
export function integerIn(n: number, limit: { min: number; max: number }) {
  return Number.isSafeInteger(n) && within(n, limit);
}
export function validInputs(p: Plan) {
  return (
    integerIn(p.days, bounds.days) &&
    Number.isSafeInteger(p.days * p.people) &&
    integerIn(p.people, bounds.people) &&
    integerIn(p.kcal, bounds.kcal) &&
    integerIn(p.level, { min: 0, max: 2 })
  );
}
export const medicineIds = ["fever-pain", "ors", "antihistamine"] as const;
export type MedicineId = (typeof medicineIds)[number];
export type FoodInfo = {
  grams: number;
  daily: number;
  code?: string;
  values?: (number | null)[];
};
export type CustomItem = {
  food?: FoodInfo;
  frozen?: boolean;
  id: string;
  name: string;
  spec: string;
  unit: string;
  target: number;
};
export type Plan = {
  portions?: Record<string, number>;
  custom?: CustomItem[];
  medicineBoxes?: Partial<Record<MedicineId, number>>;
  targets?: Partial<Record<Plan["scene"] | "combined", number>>;
  combined?: boolean;
  weights?: Record<string, number>;
  locks?: string[];
  excluded?: string[];
  limits?: number[];
  fresh?: boolean; // 兼容旧备份，首周鲜食现统一计入。
  days: number;
  people: number;
  scene: "cold" | "heat" | "plague" | "war";
  level: 0 | 1 | 2;
  kcal: number;
};
export type Item = {
  id: string;
  name: string;
  cat: string;
  spec: string;
  unit: string;
  qty: (p: Plan) => number;
  note: string;
  extra?: boolean;
  grams?: number;
  food?: FoodInfo;
  target?: number;
  nut?: number[];
};
