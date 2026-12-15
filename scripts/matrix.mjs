import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { decode, validCurrent } from "../src/archive.ts";
import { bounds, integerIn } from "../src/model.ts";
import { newPlan } from "../src/planner.ts";
import { matrixRows, csv } from "../src/export.ts";

function run() {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    options: {
      days: { type: "string" },
      people: { type: "string" },
      input: { type: "string" },
      output: { type: "string" },
      help: { type: "boolean" },
    },
  });
  if (values.help) {
    console.log(
      "bun run matrix [--days 天数] [--people 人数] [--input 备份.json] [--output 文件.csv 或 -]",
    );
    return;
  }
  let p = newPlan();
  if (values.input !== undefined) {
    const data = JSON.parse(readFileSync(values.input, "utf8"));
    p = decode(data).p;
  }
  for (const key of ["people", "days"]) {
    const raw = values[key];
    if (raw === undefined) continue;
    const value = Number(raw);
    const limit = bounds[key];
    if (!/^\d+$/.test(raw) || !integerIn(value, limit))
      throw new Error(
        (key === "days" ? "天数" : "人数") + "须为 " + limit.min + " 至 " + limit.max + " 的整数",
      );
    p[key] = value;
  }
  if (!validCurrent({ p, stock: {} })) throw Error("方案数值超出安全计算范围");
  const content = csv(matrixRows(p));
  if (values.output === "-") {
    process.stdout.write(content);
    return;
  }
  const prefix = values.input === undefined ? "plans-" : "custom-";
  const path = values.output ?? "exports/" + prefix + p.people + "p-" + p.days + "d.csv";
  if (!path.toLowerCase().endsWith(".csv")) throw new Error("输出文件须使用 .csv 扩展名");
  if (values.output === undefined) mkdirSync("exports", { recursive: true });
  writeFileSync(path, content, {
    flag: values.output === undefined && values.input === undefined ? "w" : "wx",
  });
  console.log("已生成 " + path);
}
try {
  run();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
