import { writeFileSync } from "node:fs";
import { catalog, modes, modeNames, levels, defaults, amount } from "../src/planner.ts";
// README 与 CI 约定发布固定的 180 天矩阵。
const matrixDays = 180;
const plans = modes.flatMap((scene, j) =>
  levels.map((l, level) => ({
    scene: scene === "combined" ? "cold" : scene,
    combined: scene === "combined",
    level,
    kcal: defaults[scene],
    people: 1,
    days: matrixDays,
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
  `plans-${matrixDays}.csv`,
  "\ufeff" +
    lines
      .map((line) => line.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(","))
      .join("\r\n"),
);
