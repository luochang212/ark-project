import "./endfield.css";
import { AppHeader, Title } from "./Shell";
import { Inventory } from "./Inventory";
import { Counter, Scenarios, Settings } from "./PlanControls";
import { FoodDetail, Meals, Reference } from "./Meals";
import { Mix } from "./Mix";
import { calendar } from "./menu";
import { familyOf } from "./ration";
import { HomePage } from "./HomePage";
import { saved, persist, flushPending, changedElsewhere, type SaveStatus } from "./storage";
import { flushSync } from "react-dom";
import { useRoute, useOffline } from "./useWeb";
import { Activity, useMemo, useEffect, useLayoutEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Printer, Ellipsis, Download, X } from "lucide-react";
import {
  defaultDays,
  scenes,
  names,
  levels,
  modes,
  modeNames,
  switchMode,
  modeOf,
  amount,
  calculate,
  macroPercent,
  ledger,
} from "./planner";
import { medicineIds, type CustomItem, type Plan, type Item } from "./model";
import { foodNotes } from "./food";
import { Guide, EmergencyCard } from "./Guide";
import "./style.css";

function App() {
  const [p, set] = useState<Plan>(
    saved.p ?? { scene: "cold", level: 1, people: 1, days: defaultDays, kcal: 2500 },
  );
  const marks = useRef(new Map<string, { previous: number; filled: number }>());
  const [stock, save] = useState<Record<string, number>>(saved.stock || {});
  const [blocked, block] = useState(!!saved.unreadable);
  const [house, setHouse] = useState(false);
  const [useStock, setUseStock] = useState(false);
  const [day, setDay] = useState(1);
  const [focus, locate] = useState("");
  const [panel, switchPanel] = useState(0);
  const [base, selectMix] = useState("rice");
  const status = useOffline();
  const [tab, go] = useRoute(),
    [item, show] = useState<Item | null>(null),
    [saveStatus, warn] = useState<SaveStatus>("saved");
  const restoring = useRef<((ok: boolean) => void) | null>(null);
  const initial = useRef(true);
  useEffect(() => {
    function check() {
      if (!saved.denied && changedElsewhere()) warn("conflict");
    }
    function commitInput() {
      const input = document.activeElement;
      if (input instanceof HTMLInputElement && input.type === "number") {
        flushSync(() => input.blur());
      }
    }
    function commit() {
      commitInput();
      flushPending();
    }
    function visibility() {
      if (document.hidden) commitInput();
      else check();
    }
    window.addEventListener("pagehide", commit);
    window.addEventListener("storage", check);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("pagehide", commit);
      window.removeEventListener("storage", check);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    if (initial.current) {
      initial.current = false;
      return;
    }
    if (blocked) return;
    const done = restoring.current;
    restoring.current = null;
    if (saved.denied) {
      done?.(false);
      return;
    }
    void persist(p, stock).then((result) => {
      warn(result);
      done?.(result === "saved");
    });
  }, [p, stock, blocked]);
  useEffect(() => {
    if (item) dialog.current?.showModal();
  }, [item]);
  function adjust(group = base) {
    dialog.current?.close();
    selectMix(group);
    switchPanel(1);
    go(1);
    window.scrollTo(0, 0);
  }
  function findMenu(i: Item) {
    const index = calendar(p).days.findIndex((rows) => rows.some((row) => row.item.id === i.id));
    if (index < 0) return;
    dialog.current?.close();
    locate(i.id);
    setDay(index + 1);
    go(4);
    window.scrollTo(0, 0);
  }
  const s = scenes.indexOf(p.scene),
    sceneName = p.combined ? "综合" : names[s],
    plan = useMemo(() => calculate(p), [p]);
  const { active, need, n } = plan;
  const medicineId = medicineIds.find((id) => id === item?.id);
  const percentages = macroPercent(n);
  const inventory = useMemo(() => ledger(plan, stock), [plan, stock]);
  const { have, missing } = inventory;
  function updateStock(entry: Item, quantity: number) {
    marks.current.delete(entry.id);
    save((previous) => ({ ...previous, [entry.id]: quantity }));
  }
  function saveCustom(entry: CustomItem, quantity: number | null) {
    const custom = [...(p.custom ?? [])];
    const index = custom.findIndex((i) => i.id === entry.id);
    const previousItem = custom[index];
    if (
      quantity === null ||
      quantity !== (stock[entry.id] ?? 0) ||
      previousItem?.unit !== entry.unit ||
      previousItem.spec !== entry.spec ||
      previousItem.target !== entry.target
    )
      marks.current.delete(entry.id);
    if (quantity === null) {
      if (index < 0) return;
      custom.splice(index, 1);
    } else if (index < 0) custom.push(entry);
    else custom[index] = entry;
    set({ ...p, custom });
    save((previous) => {
      const next = { ...previous };
      if (quantity === null) delete next[entry.id];
      else next[entry.id] = quantity;
      return next;
    });
  }
  function download() {
    const lines = [
      [
        "情境",
        "人数",
        "天数",
        "生活标准",
        "千卡/人/天",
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
    a.download = sceneName + "采购清单.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  return (
    <>
      <AppHeader
        tab={tab}
        status={
          saved.denied
            ? "无法访问本地存储，未保存"
            : blocked
              ? "存档异常，暂停保存"
              : saveStatus === "conflict"
                ? "其他页面已更新，暂停保存"
                : saveStatus === "failed"
                  ? "保存失败，请备份"
                  : status
        }
        open={(index) => {
          if (index === 1) switchPanel(0);
          go(index);
        }}
      />
      <main className="wrap">
        <div className="heading">
          <Title tab={tab} />
          <Scenarios p={p} set={set} />
          {tab !== 0 ? (
            <span className="more-space" aria-hidden="true" />
          ) : (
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
        <Settings p={p} set={set} />
        <Activity mode={tab === 0 ? "visible" : "hidden"}>
          <Inventory
            plan={plan}
            inventory={inventory}
            toggle={(i, checked) => {
              const mark = marks.current.get(i.id);
              if (checked) {
                marks.current.set(i.id, { previous: have(i), filled: need(i) });
                save({ ...stock, [i.id]: need(i) });
              } else if (mark && mark.filled === have(i) && mark.previous < need(i)) {
                marks.current.delete(i.id);
                save({ ...stock, [i.id]: mark.previous });
              } else show(i);
            }}
            go={go}
            adjust={adjust}
            show={show}
          />
        </Activity>
        {tab === 0 ? null : tab === 4 ? (
          <Meals
            p={p}
            stock={stock}
            show={show}
            day={day}
            setDay={setDay}
            focus={focus}
            clear={() => locate("")}
            house={house}
            setHouse={setHouse}
            inventory={useStock}
            setInventory={setUseStock}
            mix={adjust}
          />
        ) : tab === 1 ? (
          <>
            <div className="subnav">
              {["配给概览", "替换与配比", "食物成分库"].map((label, j) => (
                <button key={label} aria-pressed={panel === j} onClick={() => switchPanel(j)}>
                  {label}
                </button>
              ))}
            </div>
            {panel === 2 ? (
              <Reference show={show} />
            ) : panel === 1 ? (
              <Mix show={show} p={p} set={set} stock={stock} base={base} choose={selectMix} />
            ) : (
              <section className="article nutrients">
                <div className="ration-title">
                  <h2>每人日均配给</h2>{" "}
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
                </div>{" "}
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
                          "供能 " + percentages[0].toFixed(1) + "%",
                          "供能 " + percentages[1].toFixed(1) + "%",
                          "供能 " + percentages[2].toFixed(1) + "%",
                          "参考 ≥25 g",
                        ][j]
                      }
                    </div>
                  ))}
                </div>
                <div className="split">
                  <div>
                    <h3>食材用量 · 每人每日</h3>{" "}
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
                  </div>
                  <div>
                    <h3>能量来源</h3>
                    <div className="energy-chart">
                      {["蛋白质", "脂肪", "碳水化合物"].map((name, j) => {
                        const pct = percentages[j];
                        return (
                          <div key={name}>
                            <span>{name}</span>
                            <div>
                              <i style={{ width: Math.min(100, pct) + "%" }} />
                            </div>
                            <b>{pct.toFixed(1)}%</b>
                          </div>
                        );
                      })}
                    </div>
                    <h3>配给依据</h3>{" "}
                    <p>
                      应急口粮规划起点为 2,100 千卡。按每低于 20°C 五度增加 100
                      千卡估算，极寒示例按暴露环境 0°C 加
                      400。各情境分别保留热量目标。请按实际保暖、体型和劳动量修订，儿童、孕哺期和疾病人群需另行评估。
                    </p>
                    <p>
                      全期目标 {(p.kcal * p.days * p.people).toLocaleString()}{" "}
                      千卡。按未取整的计划食用量计算，包装余量不计入每日摄入。蛋白质、脂肪、碳水分别按每克
                      4、9、4 千卡折算，供能占比以三项折算之和为分母，餐单总热量仍按食物标示值估算。
                    </p>
                    {foodNotes.map((t) => (
                      <p key={t}>{t}</p>
                    ))}
                  </div>
                </div>{" "}
              </section>
            )}
          </>
        ) : tab === 3 ? (
          <HomePage
            plan={plan}
            inventory={inventory}
            updateStock={updateStock}
            show={show}
            conflict={saveStatus === "conflict"}
            blocked={blocked}
            denied={!!saved.denied}
            original={blocked ? saved.raw : null}
            saveCustom={saveCustom}
            restore={(data) => {
              block(false);
              setDay(1);
              locate("");
              setHouse(false);
              setUseStock(false);
              selectMix("rice");
              set(data.p);
              marks.current.clear();
              save(data.stock);
              return new Promise<boolean>((resolve) => {
                restoring.current = resolve;
              });
            }}
          />
        ) : (
          <Guide p={p} plan={plan} have={have} show={show} />
        )}
      </main>
      <dialog
        aria-labelledby="item-name"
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
            <div className="item-code">
              ITEM &nbsp; / &nbsp; {String(plan.items.indexOf(item) + 1).padStart(3, "0")}
            </div>
            <h2 id="item-name">{item.name}</h2>
            {item.cat} · {item.spec}
            {stock.otc > 0 && ["fever-pain", "antihistamine"].includes(item.id) && (
              <p>
                旧清单登记了 {stock.otc}{" "}
                套常备非处方药。请按实物分别登记退热止痛药和抗过敏药，旧套数未自动折算。
              </p>
            )}
            <p>{item.note}</p>
            {medicineId && (
              <>
                <label>
                  全家目标（盒）
                  <Counter
                    value={need(item)}
                    min={0}
                    max={9999999}
                    label={item.name + "目标"}
                    on={(value) => {
                      set({ ...p, medicineBoxes: { ...p.medicineBoxes, [medicineId]: value } });
                    }}
                  />
                </label>
                {p.medicineBoxes?.[medicineId] !== undefined && (
                  <button
                    className="detail"
                    onClick={() => {
                      const medicineBoxes = { ...p.medicineBoxes };
                      delete medicineBoxes[medicineId];
                      set({ ...p, medicineBoxes });
                    }}
                  >
                    恢复默认目标
                  </button>
                )}
                <p>
                  手动目标跨情境固定，人数和天数改变时请复核。设为 0
                  后，可在生存指南或搜索中重新添加。
                </p>
              </>
            )}
            <label>
              已有库存（{item.unit}）
              <Counter
                value={have(item)}
                min={0}
                max={9999999}
                label="库存"
                on={(v) => updateStock(item, v)}
              />
            </label>
            <FoodDetail
              item={item}
              p={p}
              mix={() => adjust(familyOf[item.id])}
              menu={() => findMenu(item)}
            />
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
                {modes.map((scene, j) => (
                  <tr key={scene}>
                    <th>{modeNames[j]}</th>
                    {([0, 1, 2] as const).map((level) => (
                      <td
                        className={modeOf(p) === scene && level === p.level ? "current" : ""}
                        key={level}
                      >
                        {amount(item, { ...switchMode(p, scene), level }) || "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              按 {p.people} 人 {p.days} 天计算。按各情境的热量目标计算。横线表示该方案未列入。
            </p>
          </article>
        )}
      </dialog>
      <div className="paper">
        <h2>
          {sceneName} · {p.people} 人 · {p.days} 天 · {levels[p.level]} · {p.kcal} kcal/人/天
        </h2>
        <EmergencyCard />
        <p>
          急救地址 __________________　紧急联系人及电话 __________________　急救药存放处
          __________________
        </p>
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
