import { csv, matrixRows, shoppingRows, scenariosFor } from "./export";
import { bounds } from "./model";
import { Atlas } from "./Atlas";
import "./endfield.css";
import { AppHeader, Title } from "./Shell";
import { Inventory } from "./Inventory";
import { Counter, Scenarios, Settings } from "./PlanControls";
import { FoodDetail, Meals, Reference } from "./Meals";
import { FoodPlan } from "./Mix";
import { calendar } from "./menu";

import { HomePage } from "./HomePage";
import { saved, persist, flushPending, changedElsewhere, type SaveStatus } from "./storage";
import { flushSync } from "react-dom";
import { useRoute, useOffline } from "./useWeb";
import { Activity, useMemo, useEffect, useLayoutEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Printer, Ellipsis, Download, X } from "lucide-react";
import {
  newPlan,
  safeQuantities,
  scenes,
  names,
  levels,
  modeOf,
  amount,
  calculate,
  macroPercent,
  ledger,
} from "./planner";
import { medicineIds, type CustomItem, type Plan, type Item } from "./model";

import { Guide, EmergencyCard } from "./Guide";
import "./style.css";

function App() {
  const [p, setPlan] = useState<Plan>(saved.p ?? newPlan());
  const [rejected, reject] = useState(0);
  function set(next: Plan) {
    if (!safeQuantities(next)) {
      reject((n) => n + 1);
      window.alert("当前人数、天数或包装用量超出可精确计算的范围，已保留原方案。");
      return false;
    }
    setPlan(next);
    return true;
  }
  const marks = useRef(new Map<string, { previous: number; filled: number }>());
  const [stock, save] = useState<Record<string, number>>(saved.stock || {});
  const [blocked, block] = useState(!!saved.unreadable);
  const [house, setHouse] = useState(false);
  const [useStock, setUseStock] = useState(false);
  const [day, setDay] = useState(1);
  const [focus, locate] = useState("");
  const [panel, switchPanel] = useState(0);
  const [base, selectMix] = useState("");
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
  function adjust(group = "") {
    dialog.current?.close();
    selectMix(group);
    switchPanel(1);
    go(1);
    window.scrollTo(0, 0);
  }
  function findMenu(i: Item) {
    const index = calendar(p).next(i);
    if (index === null) return;
    dialog.current?.close();
    locate(i.id);
    setDay(index);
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
      previousItem.food?.grams !== entry.food?.grams ||
      previousItem.target !== entry.target
    )
      marks.current.delete(entry.id);
    if (quantity === null) {
      if (index < 0) return;
      custom.splice(index, 1);
    } else if (index < 0) custom.push(entry);
    else custom[index] = entry;
    if (!set({ ...p, custom })) return;
    save((previous) => {
      const next = { ...previous };
      if (quantity === null) delete next[entry.id];
      else next[entry.id] = quantity;
      return next;
    });
  }
  function download(matrix = false) {
    const rows = matrix ? matrixRows(p) : shoppingRows(plan, inventory);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }));
    a.download =
      (matrix ? "需求矩阵" : sceneName + "采购清单") + "-" + p.people + "人-" + p.days + "天.csv";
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
                    download(true);
                    e.currentTarget.closest("details")!.open = false;
                  }}
                >
                  <Download />
                  导出需求矩阵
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
        <Settings key={rejected} p={p} set={set} />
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
              {["营养概览", "口粮计划", "食物成分库"].map((label, j) => (
                <button key={label} aria-pressed={panel === j} onClick={() => switchPanel(j)}>
                  {label}
                </button>
              ))}
            </div>
            {panel === 2 ? (
              <Reference show={show} />
            ) : panel === 1 ? (
              <FoodPlan
                show={show}
                p={p}
                set={set}
                stock={stock}
                focus={base}
                items={plan.items}
                saveCustom={saveCustom}
              />
            ) : (
              <section className="article nutrients">
                <div className="ration-title">
                  <h2>口粮的营养来源</h2>{" "}
                  <label>
                    热量目标（千卡）
                    <Counter
                      value={p.kcal}
                      {...bounds.kcal}
                      on={(kcal) => set({ ...p, kcal })}
                      label="热量目标"
                    />
                  </label>
                </div>{" "}
                <Atlas p={p} items={active} show={show} percentages={percentages} />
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
              selectMix("");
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
                    {...bounds.target}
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
                {...bounds.stock}
                label="库存"
                on={(v) => updateStock(item, v)}
              />
            </label>
            <FoodDetail item={item} p={p} mix={() => adjust(item.id)} menu={() => findMenu(item)} />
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
                {scenariosFor(p).map(({ mode: scene, name, plans }) => (
                  <tr key={scene}>
                    <th>{name}</th>
                    {plans.map((variant) => (
                      <td
                        className={
                          modeOf(p) === scene && variant.level === p.level ? "current" : ""
                        }
                        key={variant.level}
                      >
                        {amount(item, variant) || "—"}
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
          {sceneName} · {p.people} 人 · {p.days} 天 · {levels[p.level]} · 目标 {p.kcal} kcal/人/天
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
