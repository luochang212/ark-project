import { HomePage } from "./HomePage";
import { useRoute, useOffline } from "./useWeb";
import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ClipboardList,
  ChartNoAxesColumn,
  BookOpen,
  Printer,
  Ellipsis,
  Download,
  Snowflake,
  Sun,
  Biohazard,
  ShieldAlert,
  Users,
  CalendarDays,
  Layers,
  Minus,
  Plus,
  Check,
  Search,
  LayoutGrid,
  Wheat,
  Droplets,
  BriefcaseMedical,
  Bath,
  Backpack,
  Headphones,
  House,
  ChevronRight,
  X,
  HardDrive,
  SlidersHorizontal,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import { catalog, scenes, names, levels, defaults, amount, nutrition, groups } from "./planner";
import type { Plan, Item } from "./model";
import { foodNotes, foodSources } from "./food";
import { gearNotes, gearSources } from "./gear";
import cold from "./cold.svg?raw";
import heat from "./heat.svg?raw";
import plague from "./plague.svg?raw";
import war from "./war.svg?raw";
import "./style.css";

const images = [cold, heat, plague, war],
  symbols = [Snowflake, Sun, Biohazard, ShieldAlert],
  icons = [LayoutGrid, Wheat, Droplets, BriefcaseMedical, Bath, Backpack, Headphones, House];
const tabs = ["采购清单", "营养分析", "生存指南", "居家盘点"],
  nav = [ClipboardList, ChartNoAxesColumn, BookOpen, House];
const picture = images.map(
  (svg) => 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")',
);
const key = "ark-v1";
function read() {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}
const saved = read();
function Counter({
  value,
  on,
  min,
  max,
  label,
}: {
  value: number;
  on: (v: number) => void;
  min: number;
  max: number;
  label: string;
}) {
  return (
    <div className="counter">
      <button aria-label={"减少" + label} disabled={value <= min} onClick={() => on(value - 1)}>
        <Minus />
      </button>
      <input
        key={value}
        aria-label={label}
        type="number"
        min={min}
        max={max}
        defaultValue={value}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        onBlur={(e) => {
          const v = Math.max(min, Math.min(max, Math.round(+e.target.value || min)));
          e.target.value = String(v);
          on(v);
        }}
      />
      <button aria-label={"增加" + label} disabled={value >= max} onClick={() => on(value + 1)}>
        <Plus />
      </button>
    </div>
  );
}
const group = (i: Item, c: number) => !c || groups[c].includes(i.cat);
function App() {
  const [p, set] = useState<Plan>(
    saved.p ?? { scene: "cold", level: 1, people: 1, days: 184, kcal: 2500 },
  );
  const [stock, save] = useState<Record<string, number>>(saved.stock || {});
  const status = useOffline();
  const [tab, go] = useRoute(),
    [cat, choose] = useState(0),
    [q, search] = useState(""),
    [filter, filterBy] = useState(0),
    [item, show] = useState<Item | null>(null),
    [error, warn] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify({ p, stock }));
    } catch {
      warn(true);
    }
  }, [p, stock]);
  useEffect(() => {
    if (item) dialog.current?.showModal();
  }, [item]);
  const s = scenes.indexOf(p.scene),
    need = (i: Item) => amount(i, p),
    have = (i: Item) => stock[i.id] || 0,
    missing = (i: Item) => Math.max(0, need(i) - have(i));
  const active = catalog.filter(need),
    done = active.filter((i) => !missing(i)).length,
    percent = Math.round((done / active.length) * 100);

  const rows = (q.trim() ? catalog : active).filter(
    (i) =>
      group(i, cat) &&
      (i.name + i.spec + i.cat + i.note).includes(q.trim()) &&
      (!filter || (filter === 1 ? missing(i) : need(i) && !missing(i))),
  );
  const n = nutrition(p),
    water = need(catalog.find((i) => i.id === "water")!) * 5;
  function download() {
    const lines = [
      [
        "情境",
        "人数",
        "天数",
        "生活标准",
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
        names[s],
        p.people,
        p.days,
        levels[p.level],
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
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          "\ufeff" +
            lines
              .map((r) => r.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(","))
              .join("\r\n"),
        ],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    a.download = names[s] + "采购清单.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  return (
    <>
      <header>
        <div className="wrap bar">
          <strong>
            <svg width="36" height="36" viewBox="0 0 40 40">
              <rect width="40" height="40" rx="11" fill="#17614e" />
              <path d="M5 29 17 9l4 7-3 5-1-3-6 11zm10 0L26 11l10 18h-6l-4-8-5 8z" fill="white" />
            </svg>
            方舟储备
          </strong>
          <nav>
            {tabs.map((t, j) => {
              const I = nav[j];
              return (
                <button
                  key={t}
                  aria-current={j === tab ? "page" : undefined}
                  className={j === tab ? "sel" : ""}
                  onClick={() => go(j)}
                >
                  <I />
                  {t}
                </button>
              );
            })}
          </nav>
          <small>
            <HardDrive />
            {error ? "保存失败，请导出" : status}
          </small>
        </div>
      </header>
      <main className="wrap">
        <div className="heading">
          <h1>{["物资采购清单", "营养分析", "生存指南", "居家盘点"][tab]}</h1>
          {tab === 0 && (
            <details
              className="more"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.currentTarget.open = false;
                  e.currentTarget.querySelector("summary")?.focus();
                }
              }}
            >
              <summary aria-label="更多清单操作" title="更多清单操作">
                <Ellipsis />
              </summary>
              <div>
                <button
                  onClick={(e) => {
                    download();
                    e.currentTarget.closest("details")!.open = false;
                  }}
                >
                  <Download />
                  导出 CSV
                </button>
                <button
                  onClick={(e) => {
                    e.currentTarget.closest("details")!.open = false;
                    window.print();
                  }}
                >
                  <Printer />
                  打印清单
                </button>
              </div>
            </details>
          )}
        </div>
        <div className="scenes">
          {scenes.map((scene, j) => {
            const I = symbols[j];
            return (
              <button
                key={scene}
                style={{ backgroundImage: picture[j] }}
                aria-pressed={s === j}
                onClick={() => set({ ...p, scene, kcal: defaults[scene] })}
              >
                <I />
                {names[j]}
                {s === j && (
                  <b>
                    <Check />
                  </b>
                )}
              </button>
            );
          })}
        </div>
        <section className="settings">
          <label>
            <Users />
            储备人数
          </label>
          <Counter
            value={p.people}
            on={(people) => set({ ...p, people })}
            min={1}
            max={50}
            label="人数"
          />
          <label>
            <CalendarDays />
            储备天数
          </label>
          <Counter
            value={p.days}
            on={(days) => set({ ...p, days })}
            min={1}
            max={730}
            label="天数"
          />
          <label>
            <Layers />
            生活标准
          </label>
          <div className="segment">
            {levels.map((l, j) => (
              <button
                key={l}
                aria-pressed={p.level === j}
                onClick={() => set({ ...p, level: j as Plan["level"] })}
              >
                {l}
              </button>
            ))}
          </div>
        </section>
        {tab === 0 ? (
          <div className="workspace">
            <aside>
              <section>
                <h3>物资分类</h3>
                {groups.map(([g], j) => {
                  const I = icons[j];
                  return (
                    <button
                      key={g}
                      className={cat === j ? "current" : ""}
                      onClick={() => {
                        const top = document
                          .querySelector(".workspace")!
                          .getBoundingClientRect().top;
                        if (top < 0) window.scrollBy(0, top - 12);
                        choose(j);
                        search("");
                      }}
                    >
                      <I />
                      {g}
                      <small>{active.filter((i) => group(i, j)).length}</small>
                    </button>
                  );
                })}
              </section>
              <section className="summary">
                <h3>储备概览</h3>每日目标 <b>{p.kcal} kcal / 人</b>
                <br />
                安全水折算 <b>{water} L</b>
                <button onClick={() => go(2)}>
                  查看运输建议 <ArrowRight />
                </button>
              </section>
            </aside>
            <section className="list">
              <div className="toolbar">
                <div className="progress">
                  <b>采购进度</b>
                  <span>
                    {done} / {active.length}
                  </span>
                  <meter value={done} max={active.length} />
                  <b>{percent}%</b>
                </div>
                <div className="search">
                  <Search />
                  <input
                    type="search"
                    aria-label="搜索所有情境物资"
                    placeholder="搜索物资…"
                    value={q}
                    onChange={(e) => {
                      search(e.target.value);
                      choose(0);
                    }}
                  />
                </div>
                <div className="select">
                  <SlidersHorizontal />
                  <select
                    aria-label="采购状态"
                    value={filter}
                    onChange={(e) => filterBy(+e.target.value)}
                  >
                    <option value="0">全部状态</option>
                    <option value="1">待采购</option>
                    <option value="2">已备齐</option>
                  </select>
                  <ChevronDown />
                </div>
              </div>
              <div className="row labels">
                <span />
                <span>物资名称</span>
                <span>分类</span>
                <span>需求数量</span>
                <span>待采购</span>
                <span>优先级</span>
              </div>
              {rows.map((i) => (
                <div className={"row line " + (!missing(i) && need(i) ? "done" : "")} key={i.id}>
                  <input
                    type="checkbox"
                    aria-label={i.name + "备齐"}
                    disabled={!need(i)}
                    checked={!!need(i) && !missing(i)}
                    onChange={(e) => save({ ...stock, [i.id]: e.target.checked ? need(i) : 0 })}
                  />
                  <button onClick={() => show(i)}>
                    <span>
                      {i.name}
                      <small>{i.spec}</small>
                    </span>
                    <span>{i.cat}</span>
                    <span>
                      {need(i)} {i.unit}
                    </span>
                    <span>
                      {missing(i)} {i.unit}
                    </span>
                    <span>
                      <em className={i.extra ? "extra" : ""}>
                        {!need(i) ? "未列入" : i.extra ? "改善" : "必要"}
                      </em>
                    </span>
                    <ChevronRight />
                  </button>
                </div>
              ))}
              {!rows.length && (
                <p>
                  没有符合条件的物资。
                  <button
                    onClick={() => {
                      search("");
                      choose(0);
                      filterBy(0);
                    }}
                  >
                    显示全部
                  </button>
                </p>
              )}
            </section>
          </div>
        ) : tab === 1 ? (
          <section className="article">
            <h2>每人每日配给</h2>
            <label>
              热量目标（千卡）
              <Counter
                value={p.kcal}
                min={1800}
                max={3500}
                on={(kcal) => set({ ...p, kcal })}
                label="热量目标"
              />
            </label>
            <p>
              应急人口规划起点为 2,100 千卡。按每低于 20°C 五度增加 100 千卡估算，极寒示例按暴露环境
              0°C 加
              400。切换情境会恢复默认值。请按实际保暖、体型和劳动量修订，儿童、孕哺期和疾病人群需另行评估。
            </p>
            <div className="stats">
              {["能量", "蛋白质", "脂肪", "碳水化合物", "膳食纤维"].map((x, j) => (
                <div key={x}>
                  {x}
                  <h2>
                    {Math.round(n[j])} {j ? "g" : "kcal"}
                  </h2>
                  {
                    [
                      "目标 " + p.kcal,
                      "供能 " + Math.round((n[1] * 400) / n[0]) + "%",
                      "供能 " + Math.round((n[2] * 900) / n[0]) + "%",
                      "供能 " + Math.round((n[3] * 400) / n[0]) + "%",
                      "参考 ≥25 g",
                    ][j]
                  }
                </div>
              ))}
            </div>
            <p>
              全期目标 {(p.kcal * p.days * p.people).toLocaleString()}{" "}
              千卡。按未取整的计划食用量计算，包装余量不计入每日摄入。蛋白质、脂肪、碳水分别按每克
              4、9、4 千卡折算。
            </p>
            {foodNotes.map((t) => (
              <p key={t}>{t}</p>
            ))}
            <h3>每日食材用量 · 每人</h3>
            {active
              .filter((i) => i.nut)
              .map((i) => (
                <button className="detail" key={i.id} onClick={() => show(i)}>
                  {i.name}（{i.spec}）
                  <span>
                    {+((i.qty(p) * i.grams!) / p.days / p.people).toFixed(1)} g ·{" "}
                    {Math.round((i.nut![0] * i.qty(p)) / p.days / p.people)} kcal
                  </span>
                </button>
              ))}
          </section>
        ) : tab === 3 ? (
          <HomePage
            p={p}
            stock={stock}
            show={show}
            restore={(data) => {
              set(data.p);
              save(data.stock);
            }}
          />
        ) : (
          <section className="article">
            <h2>{names[s]} · 出发前核对</h2>
            <p>
              先确认道路开放、目的地安全和官方避险指令。若要求就地避险或出行危险，暂停采购。联系家人约定会合点和报平安时间，备好证件、现金、处方与纸质地图。
            </p>
            <p>
              若全靠包装水，全期水重约 {water}{" "}
              千克，未含容器及生活用水。查车主手册的额定载荷，扣除乘员与行李后分批运输，固定重物。先运急需药物、即食食品、饮水和本情境关键装备。提前落实老家可靠水源、储水、卫生设施、烹饪能源和配送，缺一项都可能缩短可支撑时间。
            </p>
            <h3>分批备水 · 按 5 L 整桶折算</h3>
            <div className="stats">
              {[...new Set([Math.min(3, p.days), Math.min(14, p.days), p.days])].map((d) => {
                const buckets = amount(
                  catalog.find((i) => i.id === "water")!,
                  { ...p, days: d },
                );
                return (
                  <div key={d}>
                    累计 {d} 天<h2>{buckets} 桶</h2>扣除已有还差{" "}
                    {Math.max(0, buckets - (stock.water || 0))} 桶
                  </div>
                );
              })}
            </div>
            <p>
              每人每天按 {s === 1 ? 6 : 4} L
              预算饮用、烹饪和刷牙用水，并非建议喝水量。上表各阶段不叠加。连同洗涤、如厕等生活用水，按每人每日
              15 L 起算，全期至少 {15 * p.days * p.people} L。高温或特殊需求应再评估。
            </p>
            <h3>首车核对 · 按名称登记已有库存</h3>
            {active
              .filter((i) =>
                [
                  "crackers",
                  "med-plan",
                  "docs",
                  "aid",
                  "radio",
                  "lamp",
                  "mask",
                  "bottle",
                  "layers",
                  "shade",
                  "isolation",
                  "evac",
                ].includes(i.id),
              )
              .map((i) => (
                <button key={i.id} className="detail" onClick={() => show(i)}>
                  {i.name}
                  <span>
                    首 {Math.min(3, p.days)} 天需 {amount(i, { ...p, days: Math.min(3, p.days) })}{" "}
                    {i.unit} ›
                  </span>
                </button>
              ))}
            <h3>{names[s]}应对要点</h3>
            {gearNotes[p.scene].map((t) => (
              <p key={t}>{t}</p>
            ))}
            <h3>库存与轮换</h3>
            <p>
              抵达后按保质期先到先用，记录开封日，每月检查受潮、虫害、包装与电池。清单勾选表示已备齐，取消会将该项库存归零。点物资名可登记部分库存并比较全部情境。消耗品用量为估算，设备和保障方案按实际能力核实，已有物资无需重复购买。库存跨情境共享，仅保存在当前浏览器，定期导出完整清单留底。
            </p>
            <h3>研究依据 · 联网访问</h3>
            {[
              [
                "联合国 · 应急营养需求",
                "https://emergency.unhcr.org/sites/default/files/2024-01/Food%20and%20nutrition%20needs%20in%20emergencies%202004.pdf",
              ],
              ...foodSources,
              ...gearSources,
            ].map(([t, url], j) => (
              <a key={j} href={url} target="_blank" rel="noreferrer">
                {t} ↗
              </a>
            ))}
          </section>
        )}
      </main>
      <dialog
        ref={dialog}
        onClose={() => show(null)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {item && (
          <article>
            <button className="close" aria-label="关闭" onClick={() => dialog.current?.close()}>
              <X />
            </button>
            <h2>{item.name}</h2>
            {item.cat} · {item.spec}
            <p>{item.note}</p>
            <label>
              已有库存（{item.unit}）
              <Counter
                value={have(item)}
                min={0}
                max={9999999}
                label="库存"
                on={(v) => save({ ...stock, [item.id]: v })}
              />
            </label>
            <h3>各情境需求量（{item.unit}）</h3>
            <table>
              <thead>
                <tr>
                  <th>情境</th>
                  {levels.map((l) => (
                    <th key={l}>{l}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scenes.map((scene, j) => (
                  <tr key={scene}>
                    <th>{names[j]}</th>
                    {([0, 1, 2] as const).map((level) => (
                      <td className={j === s && level === p.level ? "current" : ""} key={level}>
                        {amount(item, {
                          ...p,
                          scene,
                          level,
                          kcal: j === s ? p.kcal : defaults[scene],
                        }) || "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              按 {p.people} 人 {p.days} 天计算。其他情境采用默认热量。横线表示该方案未列入。
            </p>
          </article>
        )}
      </dialog>
      <div className="paper">
        <h2>
          {names[s]} · {p.people} 人 · {p.days} 天 · {levels[p.level]} · {p.kcal} kcal/人/天
        </h2>
        {active.map((i) => (
          <div key={i.id}>
            □ {i.name}（{i.spec}） 需 {need(i)}，已有 {have(i)}，待购 {missing(i)} {i.unit}
          </div>
        ))}
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
