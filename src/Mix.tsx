import { useState } from "react";
import { LockKeyhole, LockKeyholeOpen, RotateCcw } from "lucide-react";
import type { Plan, Item } from "./model";
import { amount, catalog, nutrition } from "./planner";
import { families, familyOf, shares } from "./ration";
import "./mix.css";

type Props = {
  show: (item: Item) => void;
  p: Plan;
  set: (p: Plan) => void;
  stock: Record<string, number>;
  base: string;
  choose: (base: string) => void;
};
type Measures = [number, number, number, number];
const metrics = ["待购金额", "待购净重", "待购体积", "全期烹饪"];
const units = ["元", "kg", "L", "kWh"];
const pool = catalog.filter((i) => i.nut);
const get = (id: string) => pool.find((i) => i.id === id)!;
const bases = Object.keys(families);
const empty = [0, 0, 0, 0];
const display = (n: number) => Number(n.toFixed(2)).toLocaleString("zh-CN");
const labels: Record<string, string> = {
  rice: "米饭与杂粮",
  pasta: "面食",
  nuts: "坚果",
  canola: "植物油",
  lentils: "干豆",
  raisins: "果干",
};
// These deliberately coarse placeholders are scenarios, not observed retail prices or appliance ratings.
// Rates are per kilogram: CNY, kg, litres, kWh.
const rates: Record<string, Measures> = {
  rice: [7, 1, 1.3, 0.45],
  millet: [13, 1, 1.4, 0.5],
  buckwheat: [14, 1, 1.6, 0.5],
  barley: [9, 1, 1.5, 0.8],
  flour: [6, 1, 1.9, 0.5],
  cornmeal: [8, 1, 1.6, 0.45],
  quinoa: [35, 1, 1.5, 0.55],
  oats: [16, 1, 2.8, 0.18],
  pasta: [20, 1, 2.1, 0.8],
  spaghetti: [16, 1, 1.8, 0.8],
  noodles: [10, 1, 1.8, 0.6],
  macaroni: [16, 1, 3, 0.8],
  lentils: [18, 1, 1.4, 0.7],
  peas: [13, 1, 1.4, 1],
  chickpeas: [19, 1, 1.5, 1.4],
  nuts: [70, 1, 2, 0],
  almonds: [75, 1, 1.9, 0],
  walnuts: [65, 1, 2.7, 0],
  peanuts: [25, 1, 1.8, 0],
  canola: [18, 1, 1.2, 0],
  olive: [65, 1, 1.2, 0],
  sunflower: [17, 1, 1.2, 0],
  raisins: [36, 1, 1.6, 0],
  apricot: [68, 1, 1.9, 0],
  dates: [35, 1, 1.8, 0],
  prune: [55, 1, 1.8, 0],
  milk: [90, 1, 2.3, 0.2],
  sardines: [110, 1, 1.7, 0],
  veg: [95, 1, 6, 0.65],
  tomato: [24, 1, 1.3, 0],
  fruit: [35, 1, 1.8, 0],
  cocoa: [120, 1, 1.2, 0],
};
const groupRates: Record<string, Measures> = {
  rice: [18, 1, 1.6, 0.65],
  pasta: [18, 1, 2, 0.7],
  lentils: [18, 1, 1.5, 1.2],
  nuts: [90, 1, 2.1, 0],
  canola: [28, 1, 1.2, 0],
  raisins: [66, 1, 1.8, 0],
};
function rate(i: Item): Measures {
  return rates[i.id] ?? groupRates[familyOf[i.id]] ?? [25, 1, 2, 0.6];
}
function totals(plan: Plan, stock: Props["stock"]) {
  const result: Measures = [0, 0, 0, 0];
  for (const item of pool) {
    const kg = item.grams! / 1000;
    const missing = Math.max(0, amount(item, plan) - (stock[item.id] ?? 0));
    rate(item).forEach((v, j) => {
      result[j] += v * kg * (j === 3 ? item.qty(plan) : missing);
    });
  }
  return result;
}
function replaceWeights(plan: Plan, base: string, values: Record<string, number>): Plan {
  const weights = { ...plan.weights };
  for (const id of families[base]) delete weights[id];
  return { ...plan, weights: { ...weights, ...values } };
}
function penalty(total: number[], limits: number[]) {
  return total.reduce((sum, v, j) => sum + (limits[j] > 0 ? Math.max(0, v / limits[j] - 1) : 0), 0);
}
function propose(p: Plan, stock: Props["stock"]) {
  const limits = p.limits ?? empty;
  const baseline = nutrition(p);
  function evaluate(plan: Plan) {
    const n = nutrition(plan);
    // Never worsen an existing shortfall in protein or fibre in exchange for lower cost.
    if (
      n[4] + 1e-6 < Math.min(25, baseline[4]) ||
      n[1] + 1e-6 < Math.min((n[0] * 0.1) / 4, baseline[1])
    )
      return [Infinity, Infinity];
    const total = totals(plan, stock);
    return [penalty(total, limits), total[0]];
  }
  let best = p;
  let score = evaluate(best);
  for (const base of bases) {
    if (p.locks?.includes(base)) continue;
    const eligible = families[base].filter((id) => !p.excluded?.includes(id));
    for (const [index, id] of eligible.entries()) {
      for (const other of eligible.slice(index)) {
        const trial = replaceWeights(best, base, { [id]: 1, [other]: 1 });
        const next = evaluate(trial);
        if (next[0] < score[0] || (next[0] === score[0] && next[1] < score[1])) {
          best = trial;
          score = next;
        }
      }
    }
  }
  return best;
}
// Round the decimal input before converting to a binary number. HTML number
// fields also accept scientific notation, so shift the decimal point first.
function roundedInput(raw: string, step: 1 | 0.01, max: number) {
  if (!(Number(raw) > 0)) return 0;
  if (Number(raw) >= max) return max;
  const [mantissa, exponent = "0"] = raw.toLowerCase().split("e");
  const [whole, fraction = ""] = mantissa.split(".");
  const digits = whole + fraction;
  const cut = whole.length + Number(exponent) + (step === 1 ? 0 : 2);
  if (cut < 0) return 0;
  if (cut >= digits.length) return Number(raw);
  const roundedUnits = Number(digits.slice(0, cut)) + Number(digits[cut] >= "5");
  return roundedUnits / (step === 1 ? 1 : 100);
}
function NumberField({
  value,
  label,
  max,
  step = 1,
  on,
}: {
  value: number;
  label: string;
  max: number;
  step?: 1 | 0.01;
  on: (n: number) => void;
}) {
  return (
    <input
      type="number"
      min={0}
      max={max}
      step={step}
      aria-label={label}
      key={value}
      defaultValue={value || ""}
      placeholder="0"
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
      onBlur={(e) => {
        const n = roundedInput(e.currentTarget.value, step, max);
        e.currentTarget.value = n ? String(n) : "";
        if (value !== n) on(n);
      }}
    />
  );
}
export function Mix({ show, p, set, stock, base, choose }: Props) {
  const ids = families[base];
  const portion = shares(p, base);
  const manual = ids.some((id) => !p.excluded?.includes(id) && (p.weights?.[id] ?? 0) > 0);
  const parts = Object.fromEntries(
    ids.map((id) => [
      id,
      manual && !p.excluded?.includes(id)
        ? (p.weights?.[id] ?? 0)
        : Math.round((portion[id] || 0) * 100),
    ]),
  );
  const total = totals(p, stock);
  const limits = p.limits ?? empty;
  const locked = p.locks?.includes(base) ?? false;
  const excluded = p.excluded ?? [];
  const [message, report] = useState("");
  const [undo, remember] = useState<{ start: Plan; result: Plan } | null>(null);
  const [preview, compare] = useState<{ start: Plan; next: Plan; stock: Props["stock"] } | null>(
    null,
  );
  const proposed = preview?.start === p && preview.stock === stock ? preview.next : null;
  const nextTotals = proposed ? totals(proposed, stock) : null;
  const change = (next: Plan) => {
    report("");
    compare(null);
    set(next);
  };
  const edit = (newParts: Record<string, number>, exclusions = excluded) => {
    const next = replaceWeights({ ...p, excluded: exclusions }, base, newParts);
    if (!ids.some((id) => !exclusions.includes(id) && newParts[id] > 0)) {
      const fallback = ids.find((id) => !exclusions.includes(id));
      if (!fallback) return;
      next.weights![fallback] = 1;
      report("本组至少保留一种食材，已选用" + get(fallback).name);
      compare(null);
      set(next);
      return;
    }
    change(next);
  };
  const changed = proposed
    ? bases.filter((key) => {
        const next = shares(proposed, key),
          current = shares(p, key);
        return families[key].some((id) => Math.abs((next[id] || 0) - (current[id] || 0)) > 1e-8);
      })
    : [];
  return (
    <section className="mix" id="mix">
      <div className="mix-controls">
        <div className="mix-bar mix-title">
          <h3>食材替换与配比</h3>
          <small>按热量分配，更新全部情境与餐单</small>
        </div>
        <div className="mix-bar mix-tabs">
          {bases.map((key) => (
            <button
              key={key}
              aria-pressed={key === base}
              onClick={() => {
                choose(key);
                report("");
              }}
            >
              {labels[key] ?? get(key).name}
              {p.locks?.includes(key) && <LockKeyhole size={14} aria-label="已锁定" />}
            </button>
          ))}
        </div>
        <button
          className="mix-lock"
          aria-pressed={locked}
          onClick={() =>
            change({
              ...p,
              locks: locked ? p.locks?.filter((k) => k !== base) : [...(p.locks ?? []), base],
            })
          }
        >
          {locked ? <LockKeyhole /> : <LockKeyholeOpen />}
          {locked ? "已锁定本组" : "锁定本组"}
        </button>
        <button
          className="btn mix-reset"
          onClick={() => {
            change(
              replaceWeights(
                { ...p, excluded: excluded.filter((id) => !ids.includes(id)) },
                base,
                {},
              ),
            );
          }}
        >
          <RotateCcw />
          恢复本组
        </button>
      </div>
      <div className="mix-grid" key={base}>
        <div className="mix-line mix-head">
          <span>候选食材</span>
          <span className="mix-macro">千卡 / 100 g</span>
          <span>份数</span>
          <span>占比</span>
          <span className="mix-qty">全期需求</span>
          <span>单选</span>
          <span>排除</span>
        </div>
        {ids.map((id) => {
          const item = get(id);
          const banned = excluded.includes(id);
          const frac = portion[id] || 0;
          return (
            <div className="mix-line" key={id}>
              <button className="ingredient-name" onClick={() => show(item)}>
                {item.name}
              </button>
              <span className="mix-macro">{Math.round((item.nut![0] * 100) / item.grams!)}</span>
              {banned ? (
                <span>—</span>
              ) : (
                <NumberField
                  value={parts[id]}
                  label={item.name + "份数"}
                  max={100}
                  on={(v) => edit({ ...parts, [id]: v })}
                />
              )}
              <span className="mix-share">{+(frac * 100).toFixed(1)}%</span>
              <span className="mix-qty">
                {amount(item, p)} {item.unit}
              </span>
              <button
                disabled={banned}
                aria-label={"只选" + item.name}
                onClick={() => edit({ [id]: 1 })}
              >
                只选
              </button>
              <input
                aria-label={"排除" + item.name}
                type="checkbox"
                checked={banned}
                disabled={!banned && ids.every((k) => k === id || excluded.includes(k))}
                onChange={() => {
                  const next = banned ? excluded.filter((k) => k !== id) : [...excluded, id];
                  if (ids.some((k) => p.weights?.[k] !== undefined))
                    edit({ ...parts, [id]: 0 }, next);
                  else change({ ...p, excluded: next });
                }}
              />
            </div>
          );
        })}
      </div>
      <small className="mix-hint">
        填相对份数（0–100），例如 3 份与 1 份会分配 75% 和 25%
        的热量。锁定后自动优化跳过本组。等热量替换仍会改变营养，请核对过敏原和烹饪条件。
      </small>
      <div className="mix-metrics">
        {metrics.map((metric, j) => {
          const over = limits[j] > 0 && total[j] > limits[j] + 1e-7;
          return (
            <div key={metric}>
              <span>
                {metric} · {units[j]}
              </span>
              <strong className={over ? "mix-warn" : ""}>
                {display(total[j])} {over && "超限"}
              </strong>
              <label>
                上限
                <NumberField
                  value={limits[j]}
                  max={99999999}
                  step={0.01}
                  label={metric + "上限"}
                  on={(n) => change({ ...p, limits: limits.map((v, k) => (k === j ? n : v)) })}
                />
              </label>
            </div>
          );
        })}
      </div>
      <div className="mix-bar">
        <button
          className="mix-action"
          onClick={() => {
            report("");
            compare({ start: p, stock, next: propose(p, stock) });
          }}
        >
          预览自动优化
        </button>
        <small>
          数值按示例单价、体积与能耗估算。上限填 0 即关闭。先减小超限比例之和，再节省待购金额。
        </small>
      </div>
      <div role="status">
        {message}
        {undo?.result === p && !preview && (
          <div className="mix-bar mix-preview">
            已更新配比与采购清单。
            <button
              className="btn"
              onClick={() => {
                change(undo.start);
                remember(null);
              }}
            >
              撤销优化
            </button>
          </div>
        )}
        {proposed && nextTotals && (
          <div className="mix-preview">
            {changed.length ? (
              <>
                {changed.map((k) => (
                  <div key={k}>
                    {labels[k] ?? get(k).name} ·{" "}
                    {families[k]
                      .filter((id) => shares(proposed, k)[id] > 0)
                      .map(
                        (id) =>
                          get(id).name + " " + Math.round(shares(proposed, k)[id] * 100) + "%",
                      )
                      .join(" + ")}
                  </div>
                ))}
                <div>
                  {nextTotals.map((v, j) => display(v) + " " + units[j]).join("　")} · 日均蛋白质{" "}
                  {display(nutrition(proposed)[1])} g / 纤维 {display(nutrition(proposed)[4])} g
                </div>
              </>
            ) : (
              <span>在当前库存和限制下，未找到更优组合。</span>
            )}
            {penalty(nextTotals, limits) > 1e-7 && (
              <div className="mix-warn">仍有上限未满足，请检查用量与约束。</div>
            )}
            <div className="mix-bar">
              {changed.length > 0 && (
                <button
                  className="mix-action"
                  onClick={() => {
                    remember({ start: p, result: proposed });
                    change(proposed);
                  }}
                >
                  应用方案
                </button>
              )}
              <button className="btn" onClick={() => compare(null)}>
                关闭预览
              </button>
            </div>
          </div>
        )}
      </div>
      <details>
        <summary>估算范围与每公斤假设</summary>
        <p>
          只计常规配给食品。按缺少的整包数估算采购金额、净重与体积，电耗按全期食用量估算。未计包装重量、饮水、备用口粮和其他物资。部分同组食材共用演示参数，请按实物、当地价格和实测能耗复核。逐组比较当前组合、单一食材与两种等热量组合，结果仅供参考，不保证最优或营养完整。
        </p>
        <div className="mix-rates">
          {pool.map((item) => {
            const [price, , litres, power] = rate(item);
            return (
              <div key={item.id}>
                {item.name} · {price} 元 / {litres} L / {power} kWh
              </div>
            );
          })}
        </div>
      </details>
    </section>
  );
}
