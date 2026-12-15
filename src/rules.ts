import { medicineIds, type Item, type Plan } from "./model";
type Demand = {
  basis: "person" | "household";
  scene?: Plan["scene"];
  minLevel?: Plan["level"];
  group?: number;
  wholeGroups?: boolean;
  period?: number;
  wholePeriods?: boolean;
  cap?: number;
  rate?: number;
};
export type Supply = Omit<Item, "qty"> & { rules: Demand[] };

// 条件从上至下匹配。整组和整周期分别取整，采购时才对总包装数取整。
export function compileSupplies(input: Supply[]): Item[] {
  return input.map(({ rules, ...meta }) => {
    if (!rules.length) throw Error(meta.id + " 缺少用量规则");
    for (const r of rules) {
      if (
        ![r.group ?? 1, r.period ?? 1, r.cap ?? 1].every((n) => Number.isFinite(n) && n > 0) ||
        !Number.isFinite(r.rate ?? 1) ||
        (r.rate ?? 1) < 0
      )
        throw Error(meta.id + " 用量参数无效");
    }
    const medicine = medicineIds.find((id) => id === meta.id);
    function qty(p: Plan) {
      const override = medicine && p.medicineBoxes?.[medicine];
      if (override !== undefined) return override;
      const r = rules.find(
        (rule) => (!rule.scene || rule.scene === p.scene) && p.level >= (rule.minLevel ?? 0),
      );
      if (!r) return 0;
      const groups = (r.basis === "person" ? p.people : 1) / (r.group ?? 1);
      const days = Math.min(p.days, r.cap ?? p.days);
      const periods = r.period ? days / r.period : 1;
      const count = r.wholeGroups ? Math.ceil(groups) : groups;
      return r.period && !r.wholePeriods
        ? (count * days * (r.rate ?? 1)) / r.period
        : count * Math.ceil(periods) * (r.rate ?? 1);
    }
    return { ...meta, qty };
  });
}
