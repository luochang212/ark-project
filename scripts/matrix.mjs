import { writeFileSync } from "node:fs";
import {
  defaultDays,
  catalog,
  modes,
  modeNames,
  levels,
  defaults,
  amount,
} from "../src/planner.ts";
const plans = modes.flatMap((scene, j) =>
  levels.map((l, level) => ({
    scene: scene === "combined" ? "cold" : scene,
    combined: scene === "combined",
    level,
    kcal: defaults[scene],
    people: 1,
    days: defaultDays,
    label: modeNames[j] + l,
  })),
);
const lines = [
  ["编号", "分类", "名称", "规格", "单位", ...plans.map((p) => p.label), "说明"],
  ...catalog.map((i) =>
    [i.id, i.cat, i.name, i.spec, i.unit].concat(
      plans.map((p) => amount(i, p)),
      i.note,
    ),
  ),
];
writeFileSync(
  `plans-${defaultDays}.csv`,
  "\ufeff" +
    lines
      .map((line) => line.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(","))
      .join("\r\n"),
);
