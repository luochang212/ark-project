import { writeFileSync } from "node:fs";
import { catalog, scenes, names, levels, defaults, amount } from "./planner.ts";
const plans = scenes.flatMap((scene, j) =>
  levels.map((l, level) => ({
    scene,
    level,
    kcal: defaults[scene],
    people: 1,
    days: 184,
    label: names[j] + l,
  })),
);
const lines = [
  [
    "编号",
    "分类",
    "名称",
    "规格",
    "单位",
    ...plans.map((p) => p.label),
    "说明",
  ],
  ...catalog.map((i) => [
    i.id,
    i.cat,
    i.name,
    i.spec,
    i.unit,
    ...plans.map((p) => amount(i, p)),
    i.note,
  ]),
];
writeFileSync(
  "plans-184.csv",
  "\ufeff" +
    lines
      .map((line) =>
        line.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(","),
      )
      .join("\r\n"),
);
