import type { Plan } from "./model";
import {
  amount,
  itemsFor,
  levels,
  modes,
  modeNames,
  modeOf,
  switchMode,
  type calculate,
  type ledger,
} from "./planner";

type Row = (number | string)[];
export function csv(rows: Row[]) {
  return (
    "\ufeff" +
    rows
      .map((row) => row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","))
      .join("\r\n")
  );
}
export function scenariosFor(p: Plan) {
  return modes.map((mode, j) => {
    const base = switchMode(p, mode);
    return {
      mode,
      name: modeNames[j],
      plans: levels.map((_, k): Plan => ({ ...base, level: k as Plan["level"] })),
    };
  });
}
export function matrixRows(p: Plan): Row[] {
  const columns = scenariosFor(p).flatMap(({ name, plans }) =>
    plans.map((plan) => ({
      plan,
      label: name + levels[plan.level] + " · " + plan.kcal + " kcal/人/天",
    })),
  );
  return [
    [
      "编号",
      "分类",
      "名称",
      "规格",
      "单位",
      "人数",
      "天数",
      ...columns.map((c) => c.label),
      "说明",
    ],
    ...itemsFor(p).map((i) =>
      ([i.id, i.cat, i.name, i.spec, i.unit, p.people, p.days] as Row).concat(
        columns.map((c) => amount(i, c.plan)),
        i.note,
      ),
    ),
  ];
}
export function shoppingRows(
  plan: ReturnType<typeof calculate>,
  inventory: ReturnType<typeof ledger>,
): Row[] {
  const { p, active, need } = plan;
  const { have, missing } = inventory;
  const sceneName = modeNames[modes.indexOf(modeOf(p))];
  return [
    [
      "情境",
      "人数",
      "天数",
      "生活标准",
      "热量目标（千卡/人/天）",
      "类别",
      "物资",
      "规格",
      "单位",
      "需求",
      "已有",
      "待购",
      "优先级",
      "备注",
    ],
    ...active.map((i) => [
      sceneName,
      p.people,
      p.days,
      levels[p.level],
      p.kcal,
      i.cat,
      i.name,
      i.spec,
      i.unit,
      need(i),
      have(i),
      missing(i),
      i.extra ? "改善" : "必要",
      i.note,
    ]),
  ];
}
