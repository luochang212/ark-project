export const medicineIds = ["fever-pain", "ors", "antihistamine"] as const;
export type MedicineId = (typeof medicineIds)[number];
export type Plan = {
  medicineBoxes?: Partial<Record<MedicineId, number>>;
  targets?: Partial<Record<Plan["scene"] | "combined", number>>;
  combined?: boolean;
  weights?: Record<string, number>;
  locks?: string[];
  excluded?: string[];
  limits?: number[];
  fresh?: boolean;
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
