import { per100 } from "./sources";
import { Dropdown } from "./Dropdown";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import type { Item, Plan } from "./model";
import { crackers, reserveDays } from "./food";
import { amount, catalog } from "./planner";
import { calendar, meals, nutrients, type Ingredient } from "./menu";
import { macros, references, foodCode, gramsFor } from "./ration";
import { microNames, units, nutrientRefs, nutrientSource } from "./nutrients";
import "./meals.css";

const names = [...macros, ...microNames];
const unit = (k: number) => units[k];
const num = (v: number) => Number(v.toFixed(1)).toLocaleString("zh-CN");
const deficit = (left: number) => left < -1e-6;
const known = (parts: Ingredient[], k: number) => parts.some((r) => per100(r.item, k) != null);
const partial = (parts: Ingredient[], k: number) => parts.some((r) => per100(r.item, k) == null);
function Numbers({ values, offset = 0 }: { values: (number | null)[]; offset?: number }) {
  return (
    <div className="nut-grid">
      {values.map((v, k) => (
        <div key={names[k + offset]}>
          <small>{names[k + offset]}</small>
          <b>
            {v === null
              ? "—"
              : k + offset >= 5
                ? v.toLocaleString("zh-CN", { maximumSignificantDigits: 4 })
                : num(v)}{" "}
            <small>{unit(k + offset)}</small>
          </b>
        </div>
      ))}
    </div>
  );
}
function Micro({ parts, divisor }: { parts: Ingredient[]; divisor: number }) {
  const missing = new Set<string>();
  const values = names.slice(5).map((name, index) =>
    !parts.some((r) => per100(r.item, index + 5) != null)
      ? null
      : parts.reduce((sum, { item, g }) => {
          const value = per100(item, index + 5);
          if (value == null) missing.add(name + " / " + item.name);
          return sum + ((value ?? 0) * g) / 100 / divisor;
        }, 0),
  );
  return (
    <details className="trace">
      <summary>
        当日矿物质与维生素估算 <ChevronDown aria-hidden="true" />
      </summary>
      <Numbers values={values} offset={5} />
      <p>
        按标签和同类食品原料加总，不含调味盐、强化冲饮和烹调损耗。混合蔬菜以冻干红甜椒作参考，配方差异可能很大。
        {missing.size ? "缺测项未计入：" + [...missing].join("、") + "。" : ""}
        请按实物标签核对，不用于判断是否达标。
      </p>
    </details>
  );
}
export function FoodDetail({
  item,
  p,
  mix,
  menu,
}: {
  item: Item;
  p: Plan;
  mix: () => void;
  menu: () => void;
}) {
  const ref = references.get(foodCode(item.id));
  if (item.food) {
    const source = item.food.code ? references.get(item.food.code) : undefined;
    return (
      <div className="foodDetail">
        <h3>每 100 g 营养成分</h3>
        <Numbers values={names.map((_, k) => per100(item, k))} />
        <p>
          标签填写项：{names.filter((_, k) => item.food?.values?.[k] != null).join("、") || "无"}。
          {source ? "其余参考 " + source.name + " · FDC " + source.code + "。" : ""}缺测以横线表示。
        </p>
        <button className="btn" onClick={mix}>
          口粮计划 <ArrowRight />
        </button>
      </div>
    );
  }
  if (!item.nut)
    return ref ? (
      <div className="foodDetail">
        <h3>每 100 g 参考值</h3>
        <Numbers values={ref.values} />
        <p>
          {ref.name} · FDC {ref.code}，未计入常规餐单。
        </p>
      </div>
    ) : null;
  const values = item.nut.map((n) => (100 * n) / item.grams!);
  return (
    <div className="foodDetail">
      <h3>每 100 g 营养成分</h3>
      <Numbers values={[...values, ...(ref?.values.slice(5) ?? [])]} />
      <p>
        前五项为配给估值。微量数据参考 {ref?.name}（FDC {ref?.code}
        ），并非实物检测值。缺测以横线表示。
      </p>
      <div className="meal-actions">
        <button className="btn" onClick={mix}>
          口粮计划 <ArrowRight />
        </button>
        {item.qty(p) > 0 && (
          <button className="btn" onClick={menu}>
            查看用餐日期 <ArrowRight />
          </button>
        )}
      </div>
    </div>
  );
}
const stockRefs = new Map(catalog.filter((i) => foodCode(i.id)).map((i) => [foodCode(i.id), i]));
export function Reference({ show }: { show: (i: Item) => void }) {
  const [q, search] = useState("");
  const visible = nutrientRefs.filter((r) => (r.name + r.code).includes(q.trim()));
  return (
    <section className="library">
      <h3>食物成分库 · {nutrientRefs.length} 种</h3>
      <p>
        每 100 g 可食部。来自{" "}
        <a href={nutrientSource} target="_blank" rel="noreferrer">
          USDA FoodData Central ↗
        </a>
        。缺测以横线表示。含生鲜及熟食，可在口粮计划中新增食品并关联参考数据。
      </p>
      <input
        type="search"
        className="btn"
        placeholder="查食物名称或 FDC 编号"
        aria-label="查食物成分"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <div className="ledger">
        <table>
          <thead>
            <tr>
              <th>食物</th>
              {names.map((name, k) => (
                <th key={name}>
                  {name} · {unit(k)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.code}>
                <td>
                  {stockRefs.has(r.code) && (
                    <button className="ref-link" onClick={() => show(stockRefs.get(r.code)!)}>
                      查看物资
                    </button>
                  )}
                  <a
                    href={"https://fdc.nal.usda.gov/food-details/" + r.code + "/nutrients"}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {r.name}
                  </a>
                </td>
                {r.values.map((v, k) => (
                  <td key={names[k]}>{v ?? "—"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && <p>无匹配成分记录</p>}
      </div>
    </section>
  );
}
const slots = ["早餐", "午餐", "晚餐", "加餐"];
export function Meals({
  p,
  stock,
  show,
  day,
  setDay,
  focus,
  clear,
  mix,
  house,
  setHouse,
  inventory,
  setInventory,
}: {
  p: Plan;
  stock: Record<string, number>;
  show: (i: Item) => void;
  day: number;
  setDay: (v: number) => void;
  focus: string;
  clear: () => void;
  house: boolean;
  setHouse: (v: boolean) => void;
  inventory: boolean;
  setInventory: (v: boolean) => void;
  mix: (base?: string) => void;
}) {
  const schedule = useMemo(() => calendar(p), [p]);
  const { active } = schedule;
  const multiplier = house ? 1 : p.people;
  const d = Math.min(day, p.days);
  const chosen = active.find((i) => i.id === focus);
  const matching = useMemo(() => {
    const dates: number[] = [];
    if (chosen) {
      let cursor = Math.max(0, d - 15);
      while (dates.length < 32) {
        const hit = schedule.next(chosen, cursor);
        if (hit === null) break;
        dates.push(hit);
        cursor = hit;
      }
    }
    return dates;
  }, [chosen, d, schedule]);
  const firstShortage = useMemo(
    () => (inventory ? schedule.shortage(stock) : null),
    [inventory, schedule, stock],
  );
  const reserve = amount(crackers, p);
  const today = schedule.at(d);
  const summary = nutrients(today).map((n, k) => (known(today, k) ? n / multiplier : null));
  const dishes = meals(today, d);
  const viewDay = (v: number) => setDay(Math.min(p.days, Math.max(1, Math.round(v))));
  const week = d - 1 - ((d - 1) % 7);
  const startWeek = Math.max(0, week / 7 - 16);
  return (
    <>
      <section className="meal-panel">
        <div className="meal-actions">
          <button
            className="btn"
            disabled={d === 1}
            aria-label="上一天"
            onClick={() => viewDay(d - 1)}
          >
            <ChevronLeft />
          </button>
          <label>
            第
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={p.days}
              key={d}
              aria-label="餐单日期"
              defaultValue={d}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              onBlur={(e) => {
                viewDay(+e.target.value);
                e.target.value = String(Math.min(p.days, Math.max(1, Math.round(+e.target.value))));
              }}
            />
            天 / {p.days} 天
          </label>
          <button
            className="btn"
            disabled={d === p.days}
            aria-label="下一天"
            onClick={() => viewDay(d + 1)}
          >
            <ChevronRight />
          </button>
          <Dropdown
            label="选择周次"
            value={week}
            onChange={(start) => viewDay(start + 1)}
            options={Array.from(
              { length: Math.min(33, Math.ceil(p.days / 7) - startWeek) },
              (_, j) => ({
                value: 7 * (startWeek + j),
                label: `第 ${startWeek + j + 1} 周`,
              }),
            )}
          />
          <div className="segment">
            {["每人", "全家"].map((l, j) => (
              <button key={l} aria-pressed={Number(house) === j} onClick={() => setHouse(!!j)}>
                {l}
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => mix(chosen?.id)}>
            调整食材 <ArrowRight />
          </button>
        </div>
        {chosen && (
          <div className="meal-actions">
            <b>{chosen.name} · 附近用餐日期</b>
            <Dropdown
              label="用餐日期"
              placeholder="选择日期"
              value={matching.includes(d) ? d : null}
              onChange={viewDay}
              options={matching.map((n) => ({ value: n, label: `第 ${n} 天` }))}
            />
            <button onClick={clear}>取消定位</button>
          </div>
        )}
        <div className="week">
          {Array.from({ length: Math.min(7, p.days - week) }).map((_, j) => {
            const index = week + j + 1;
            return (
              <button
                aria-label={"第" + index + "天"}
                key={index}
                aria-pressed={index === d}
                onClick={() => viewDay(index)}
              >
                <span>
                  <span className="dayword">第 </span>
                  {index}
                  <span className="dayword"> 天</span>
                </span>
              </button>
            );
          })}
        </div>
        <Numbers values={summary} />
        {!today.length ? (
          <p>当天未安排食材，可到口粮计划中添加。</p>
        ) : (
          macros.some((_, k) => partial(today, k)) && (
            <p>
              以下项目仅合计有数据的食品，全部缺失时显示横线：
              {macros.filter((_, k) => partial(today, k)).join("、")}。
            </p>
          )
        )}
        <Micro parts={today} divisor={multiplier} />
      </section>
      <div className="dish-list">
        {dishes.map((dish, j) => (
          <section className="dish" key={slots[j]}>
            <div>
              <b>{slots[j]}</b>
              <small>
                {partial(dish.ingredients, 0) && known(dish.ingredients, 0) ? "已知 " : ""}
                {known(dish.ingredients, 0)
                  ? Math.round(nutrients(dish.ingredients)[0] / multiplier)
                  : "—"}{" "}
                kcal
              </small>
            </div>
            <div className="ingredients">
              {dish.ingredients.map(({ item, g }) => (
                <button
                  key={item.id}
                  className={chosen === item ? "current" : ""}
                  onClick={() => show(item)}
                >
                  {item.name}
                  <b>{num(g / multiplier)} g</b>
                </button>
              ))}
            </div>
            <button className="dish-trigger" popoverTarget={`nutrition-${j}`}>
              本餐营养 <ChevronUp aria-hidden="true" />
            </button>
            <div
              className="dish-nutrition"
              id={`nutrition-${j}`}
              popover="auto"
              role="group"
              aria-label={`${slots[j]}营养`}
            >
              <dl>
                {nutrients(dish.ingredients)
                  .slice(1)
                  .map((n, k) => (
                    <div key={macros[k + 1]}>
                      <dt>
                        {macros[k + 1]}
                        {partial(dish.ingredients, k + 1) && known(dish.ingredients, k + 1)
                          ? "（已知）"
                          : ""}
                      </dt>
                      <dd>{known(dish.ingredients, k + 1) ? num(n / multiplier) : "—"} g</dd>
                    </div>
                  ))}
              </dl>
            </div>
          </section>
        ))}
      </div>
      <section className="meal-panel">
        <div className="meal-actions">
          <h3>第 {d} 天 · 全家食材消耗</h3>
          <div className="segment">
            {["按备齐推演", "按已有推演"].map((l, j) => (
              <button
                key={l}
                aria-pressed={Number(inventory) === j}
                onClick={() => setInventory(!!j)}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="first-shortage" role="status">
          {!inventory ? (
            "按采购需求备齐后开始消耗"
          ) : firstShortage === null ? (
            "已有库存覆盖全期常规餐单"
          ) : (
            <button onClick={() => viewDay(firstShortage)}>
              第 {firstShortage} 天首次缺料 · 查看当日缺口 <ArrowRight />
            </button>
          )}
        </div>
        <p>
          按干重或罐头可食部计，表内均为克。日末余量从期初整包装扣除累计消耗，负数表示缺口。仅作推演，不修改实际库存。显示值四舍五入。
        </p>
        <div className="ledger">
          <table>
            <thead>
              <tr>
                {["食材", "期初", "当日用量", "累计消耗", "日末余量", "全期需用"].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {active.map((item) => {
                const consumed = schedule.used(item, d),
                  start = (inventory ? stock[item.id] || 0 : amount(item, p)) * item.grams!;
                const left = start - consumed;
                return (
                  <tr key={item.id} className={chosen === item ? "current" : ""}>
                    <td>
                      <button onClick={() => show(item)}>{item.name}</button>
                    </td>
                    <td>{num(start)}</td>
                    <td>{num(today.find((r) => r.item.id === item.id)?.g ?? 0)}</td>
                    <td>{num(consumed)}</td>
                    <td className={deficit(left) ? "deficit" : ""}>
                      {Math.abs(left) < 0.05 ? (deficit(left) ? "缺 <0.1" : "0") : num(left)}
                    </td>
                    <td>{num(gramsFor(item, p))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button className="detail" onClick={() => show(crackers)}>
          断炊备用 · {crackers.name}
          <span>
            全家 {reserveDays(p)} 天共 {reserve} 包 · 已有 {stock.crackers ?? 0} 包 ›
          </span>
        </button>
        <p>
          每人另预留维 C 冲饮 1 条、加碘盐最多 2
          g，按标签和餐中已有钠量调整。调味品、首周鲜食、饮水、断炊备用食品不计入这份常规餐单。烹饪前核对过敏原和能源，按份现做。营养数据为估算。
        </p>
      </section>
    </>
  );
}
