import { bounds } from "./model";
import { useState } from "react";
import { CustomEditor } from "./CustomEditor";
import type { Item, Plan, CustomItem } from "./model";
import { amount, shortfall } from "./planner";
import { cans, references } from "./ration";
import { nutrientSources, per100 } from "./sources";
import "./mix.css";

export function FoodPlan({
  p,
  set,
  items,
  show,
  stock,
  saveCustom,
  focus,
}: {
  p: Plan;
  set: (p: Plan) => void;
  items: Item[];
  show: (item: Item) => void;
  stock: Record<string, number>;
  saveCustom: (entry: CustomItem, quantity: number | null) => void;
  focus: string;
}) {
  const [editing, edit] = useState<CustomItem | null>();
  const [query, search] = useState("");
  const [all, expand] = useState(false);
  const foods = [...items.filter((i) => i.food), ...items.filter((i) => i.nut)];
  const { rows, total, missing } = nutrientSources(foods, p, 0);
  const visible = foods.filter((i) =>
    query.trim()
      ? i.name.includes(query.trim())
      : all || i.food || i.qty(p) > 0 || (p.portions?.[i.id] ?? 0) > 0,
  );
  function change(i: Item, g?: number) {
    if (i.food) {
      const entry = p.custom!.find((c) => c.id === i.id)!;
      saveCustom({ ...entry, food: { ...i.food, daily: g ?? 0 } }, stock[i.id] ?? 0);
      return;
    }
    const portions = { ...p.portions };
    if (g === undefined) delete portions[i.id];
    else portions[i.id] = g;
    set({ ...p, portions });
  }
  return (
    <section className="article food-plan">
      <div className="ration-title">
        <h2>口粮计划</h2>
        <button className="btn" onClick={() => edit(null)}>
          ＋ 新增食品
        </button>
      </div>
      <div className="plan-summary">
        <b>{rows.length} 种食品</b>
        <span>
          每人每日{missing.length ? "已知" : ""}热量{" "}
          <strong>
            {rows.length === missing.length ? "—" : Math.round(total).toLocaleString()}
          </strong>{" "}
          kcal
        </span>
        <span>目标 {p.kcal.toLocaleString()} kcal</span>
        {missing.length > 0 && <span>{missing.length} 种缺热量数据</span>}
      </div>
      <p>填 0 停用，搜索可重新加入。手动克数跨情境保留，其他食材不自动补差。罐头按整罐安排。</p>
      <div className="ration-title">
        <input
          className="btn"
          type="search"
          placeholder="搜索全部食品，含未选用项"
          aria-label="搜索计划食品"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <button
          className="btn"
          aria-pressed={all}
          onClick={() => {
            search("");
            expand(!all);
          }}
        >
          {all ? "收起未选食品" : "查看全部食品"}
        </button>
        <button
          className="btn"
          onClick={() => {
            if (confirm("停用所有未手动设置克数的内置食品？保留自定义食品、手动用量和库存。")) {
              set({
                ...p,
                portions: {
                  ...Object.fromEntries(foods.filter((i) => i.nut).map((i) => [i.id, 0])),
                  ...p.portions,
                },
              });
              search("");
              expand(false);
            }
          }}
        >
          停用推荐
        </button>
        <button
          className="btn"
          onClick={() => {
            if (confirm("恢复内置推荐用量并停用自定义食品？保留食品资料、家庭目标和库存。"))
              set({
                ...p,
                portions: undefined,
                weights: undefined,
                excluded: undefined,
                locks: undefined,
                limits: undefined,
                custom: p.custom?.map((c) =>
                  c.food ? { ...c, food: { ...c.food, daily: 0 } } : c,
                ),
              });
          }}
        >
          恢复推荐
        </button>
      </div>
      <div className="portion-row portion-head">
        <span>食品 / 规格</span>
        <span>克 / 人 / 天</span>
        <span>日均千卡</span>
        <span>全家待购</span>
        <span>操作</span>
      </div>
      {visible.map((i) => {
        const entry = p.custom?.find((c) => c.id === i.id);
        const daily =
          i.food?.daily ?? p.portions?.[i.id] ?? (i.qty(p) * i.grams!) / p.days / p.people;
        const g = (i.qty(p) * i.grams!) / p.days / p.people;
        const kcal = per100(i, 0);
        const source = i.food
          ? [
              i.food.values?.some((v) => v != null) ? "标签" : "",
              i.food.code ? "参考 · " + references.get(i.food.code)?.name : "",
            ]
              .filter(Boolean)
              .join(" + ") || "暂无营养数据"
          : p.portions?.[i.id] === undefined
            ? "推荐用量"
            : "手动用量";
        return (
          <div className="portion-row" key={i.id} data-active={g > 0}>
            <button onClick={() => (entry ? edit(entry) : show(i))}>
              {i.name}
              <small>
                {i.spec} · {source}
              </small>
            </button>
            <input
              type="number"
              key={daily}
              {...bounds.daily}
              step="any"
              inputMode="decimal"
              aria-label={i.name + "每日克数"}
              autoFocus={focus === i.id && p.portions?.[i.id] === undefined}
              defaultValue={i.food || p.portions?.[i.id] !== undefined ? daily : +daily.toFixed(1)}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              onBlur={(e) => {
                const el = e.currentTarget;
                if (!el.value || !el.validity.valid) el.value = el.defaultValue;
                else if (+el.value !== +el.defaultValue) change(i, +el.value);
              }}
            />
            <span>
              {g && kcal != null ? +((kcal * g) / 100).toFixed(1) : "—"}
              {cans.includes(i.id) && <small>{i.qty(p)} 罐 / 全期</small>}
            </span>
            <span>
              {shortfall(amount(i, p), stock[i.id] ?? 0)} {i.unit}
            </span>
            <button
              onClick={() =>
                entry ? edit(entry) : change(i, p.portions?.[i.id] !== undefined ? undefined : 0)
              }
              disabled={!entry && !g && p.portions?.[i.id] === undefined}
            >
              {entry ? "编辑" : p.portions?.[i.id] !== undefined ? "恢复" : "停用"}
            </button>
          </div>
        );
      })}
      {!visible.length && <p>搜索已有食品或新增食品，填入每天要吃的克数。营养信息选填。</p>}
      {editing !== undefined && (
        <CustomEditor
          asFood
          plan={p}
          entry={editing}
          items={items}
          stock={editing ? (stock[editing.id] ?? 0) : 0}
          close={() => edit(undefined)}
          save={(entry, n) => {
            saveCustom(entry, n);
            edit(undefined);
            search("");
          }}
        />
      )}
    </section>
  );
}
