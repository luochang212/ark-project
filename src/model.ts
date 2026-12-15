export const medicineIds = ["fever-pain", "ors", "antihistamine"] as const;
export type MedicineId = (typeof medicineIds)[number];
export type CustomItem = {
  frozen?: boolean;
  id: string;
  name: string;
  spec: string;
  unit: string;
  target: number;
};
export type Plan = {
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
  nut?: number[];
};
