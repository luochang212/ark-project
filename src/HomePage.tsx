import { bounds } from "./model";
import notice from "../NOTICE?raw";
import brand from "../BRAND.md?raw";
import license from "../LICENSE?raw";
import { decode, snapshot, type Data } from "./archive";
import { useState, useRef, useEffect } from "react";
import {
  Database,
  Download,
  Upload,
  Search,
  Boxes,
  PackageCheck,
  PackageMinus,
  Archive,
  X,
} from "lucide-react";
import { tasks } from "./home";
import {
  itemsFor,
  stockedItems,
  modeNames,
  modes,
  modeOf,
  groups,
  type calculate,
  type ledger,
} from "./planner";
import { CustomEditor } from "./CustomEditor";
import type { Item, CustomItem } from "./model";
import { Counter } from "./PlanControls";
import { Dropdown } from "./Dropdown";
import "./home.css";

const categories = [
  ...groups.map(([name], index) => ({
    label: index ? name : "全部分类",
    matches: (i: Item) => !index || groups[index].includes(i.cat),
  })),
  { label: "自定义", matches: (i: Item) => i.id.startsWith("custom-") },
  { label: "冷冻食品", matches: (i: Item) => i.cat === "冷冻食品" },
  ...tasks.map(([label, ids]) => ({ label, matches: (i: Item) => ids.some((id) => id === i.id) })),
];

function download(text: string, label: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = label + "-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function HomePage({
  plan,
  inventory,
  updateStock,
  restore,
  saveCustom,
  conflict,
  blocked,
  denied,
  original,
  show,
}: {
  plan: ReturnType<typeof calculate>;
  inventory: ReturnType<typeof ledger>;
  updateStock: (i: Item, quantity: number) => void;
  conflict: boolean;
  blocked: boolean;
  denied: boolean;
  original?: string | null;
  restore: (data: Data) => Promise<boolean>;
  saveCustom: (entry: CustomItem, quantity: number | null) => void;
  show: (i: Item) => void;
}) {
  const [managing, manage] = useState(false);
  const [editing, edit] = useState<CustomItem | null>();
  const { p, need, active, items: catalog } = plan;
  const { stock, have, missing } = inventory;
  const [query, search] = useState("");
  const [category, choose] = useState(0);
  const [view, select] = useState(0);
  const views = [
    { title: "全部物资", icon: Boxes, items: [...active, ...catalog.filter((i) => !need(i))] },
    { title: "有库存", icon: PackageCheck, items: stockedItems(catalog, stock) },
    { title: "待补齐", icon: PackageMinus, items: active.filter(missing) },
    { title: "计划外库存", icon: Archive, items: catalog.filter((i) => have(i) && !need(i)) },
  ];
  const rows = views[view].items.filter(
    (i) => categories[category].matches(i) && (i.name + i.cat + i.spec).includes(query.trim()),
  );
  function reset() {
    search("");
    choose(0);
    select(0);
  }
  const warning = conflict
    ? "其他页面已更改存档，本页修改未保存。请先下载本页备份，再刷新读取最新存档。"
    : blocked
      ? "无法读取原存档，已暂停自动保存。请先下载异常原存档，再恢复有效备份。"
      : denied
        ? "浏览器禁止访问本地存储，本次修改不会保存。请下载备份，或改用允许存储的浏览器。"
        : "";
  return (
    <div className="stockbook">
      <div className="stock-views">
        {views.map(({ title, items, icon: Icon }, index) => (
          <button key={title} aria-pressed={view === index} onClick={() => select(index)}>
            <Icon />
            <span>{title}</span>
            <b>{items.length}</b>
          </button>
        ))}
      </div>
      <section className="stock-tools" aria-label="库存管理">
        <div className="stock-controls">
          <div className="stock-find">
            <Search />
            <input
              aria-label="搜索库存"
              placeholder="搜索物资或规格"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {query && (
              <button aria-label="清空库存搜索" onClick={() => search("")}>
                <X />
              </button>
            )}
          </div>
          <Dropdown
            label="盘点分类"
            value={category}
            onChange={choose}
            options={categories.map(({ label }, value) => ({ label, value }))}
          />
          <button className="add-stock" onClick={() => edit(null)}>
            ＋ 新增物资
          </button>
          <button className="btn data-toggle" aria-haspopup="dialog" onClick={() => manage(true)}>
            <Database />
            数据与设备
          </button>
        </div>
        {warning && <p role="alert">{warning}</p>}
        {managing && (
          <BackupPanel
            current={{ p, stock }}
            original={original}
            warning={warning}
            close={() => manage(false)}
            restore={async (data) => {
              reset();
              return restore(data);
            }}
          />
        )}
        {editing !== undefined && (
          <CustomEditor
            plan={p}
            entry={editing}
            stock={editing ? (stock[editing.id] ?? 0) : 0}
            items={catalog}
            close={() => edit(undefined)}
            save={(entry, value) => {
              saveCustom(entry, value);
              reset();
              if (value !== null) search(entry.name);
              edit(undefined);
            }}
          />
        )}
      </section>
      <section className="stock-list" aria-label="库存明细">
        <div className="stock-caption">
          <strong>
            {views[view].title} · {rows.length} 项
          </strong>
          <span>填写实有数量，各情境共享库存</span>
        </div>
        <div className="stock-grid stock-head">
          <span>物资 / 规格</span>
          <span>本期需求</span>
          <span>实有库存</span>
          <span>缺口</span>
        </div>
        {rows.map((i) => {
          const gap = missing(i);
          const status = gap ? "缺 " + gap + " " + i.unit : need(i) ? "已备齐" : "计划外";
          return (
            <div className="stock-grid stock-row" key={i.id}>
              <button
                className="stock-name"
                aria-label={i.name + " · " + status}
                onClick={() =>
                  i.id.startsWith("custom-")
                    ? edit(p.custom?.find((entry) => entry.id === i.id))
                    : show(i)
                }
              >
                <strong>{i.name}</strong>
                <small>
                  {i.cat} · {i.spec}
                  {i.id.startsWith("custom-") && " · 编辑"}
                </small>
              </button>
              <span className="stock-need">{need(i) ? need(i) + " " + i.unit : "—"}</span>
              <div className="stock-count">
                <Counter
                  label={i.name + "库存"}
                  {...bounds.stock}
                  value={have(i)}
                  on={(value) => updateStock(i, value)}
                />
                <span>{i.unit}</span>
              </div>
              <span className="stock-gap" data-short={!!gap}>
                {status}
              </span>
            </div>
          );
        })}
        {!rows.length && (
          <div className="stock-empty">
            {query || category
              ? "没有符合筛选条件的物资"
              : ["", "还没有登记库存", "本期物资已全部备齐", "没有计划外库存"][view]}
            <button className="btn" onClick={reset}>
              查看全部物资
            </button>
          </div>
        )}
      </section>
      <a
        className="stock-reference"
        href="https://www.luochang.ink/posts/inventory_list/"
        target="_blank"
        rel="noreferrer"
      >
        参考原文 · 居家物资清单 ↗
      </a>
    </div>
  );
}

function describe({ p, stock }: Data) {
  return [
    modeNames[modes.indexOf(modeOf(p))],
    p.people + " 人",
    p.days + " 天",
    stockedItems(itemsFor(p), stock).length + " 项有库存",
  ].join(" · ");
}

function BackupPanel({
  current,
  original,
  warning,
  close,
  restore,
}: {
  current: Data;
  original?: string | null;
  warning: string;
  close: () => void;
  restore: (data: Data) => Promise<boolean>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [message, notify] = useState("");
  const [preview, select] = useState<{ name: string; data: Data }>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  async function load(file: File) {
    setBusy(true);
    notify("");
    try {
      const data = decode(JSON.parse(await file.text()));
      select({ name: file.name, data });
    } catch {
      notify("无法识别备份，原库存已保留。");
    } finally {
      setBusy(false);
    }
  }
  async function apply(data: Data) {
    setBusy(true);
    const saved = await restore(data);
    select(undefined);
    notify(saved ? "已恢复备份" : "已恢复到当前页面，但保存失败，请立即下载备份。");
    setBusy(false);
  }
  return (
    <dialog
      className="stock-backup"
      aria-labelledby="backup-title"
      ref={dialog}
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <article>
        <button className="close" aria-label="关闭数据面板" onClick={() => dialog.current?.close()}>
          <X />
        </button>
        <div className="item-code">居家盘点 / 本地存档</div>
        <h2 id="backup-title">数据与设备</h2>
        <p>数据仅保存在当前浏览器。换设备或切换到离线文件前，请先下载备份。</p>
        {warning && <p role="alert">{warning}</p>}
        {original != null && (
          <button className="detail" onClick={() => download(original, "方舟计划-异常原存档")}>
            下载异常原存档
            <Download />
          </button>
        )}
        <h3>当前方案</h3>
        <p>{describe(current)}</p>
        <button
          className="btn backup-primary"
          onClick={() => download(JSON.stringify(snapshot(current)), "方舟计划")}
        >
          <Download />
          下载备份
        </button>
        <p>JSON 文件包含方案、库存和自定义物资。</p>
        <h3>从备份恢复</h3>
        {preview ? (
          <div className="backup-preview">
            <strong>{preview.name}</strong>
            <p>{describe(preview.data)}</p>
            <p>确认后会覆盖当前方案和全部库存，无法撤销。</p>
            <div>
              <button className="btn" disabled={busy} onClick={() => select(undefined)}>
                取消
              </button>
              <button
                className="btn backup-primary"
                disabled={busy}
                onClick={() => void apply(preview.data)}
              >
                确认覆盖并恢复
              </button>
            </div>
          </div>
        ) : (
          <>
            <p>选择文件后可以先核对内容，确认后才会覆盖当前数据。</p>
            <label className="restore">
              <Upload />
              恢复 JSON 备份
              <input
                type="file"
                accept=".json"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void load(file);
                  e.target.value = "";
                }}
              />
            </label>
          </>
        )}
        {message && <p role="status">{message}</p>}
        <details className="legal-notice">
          <summary>许可与品牌声明</summary>
          <p>{notice}</p>
          {brand
            .trim()
            .split(/^##? /m)
            .filter(Boolean)
            .map((section) => {
              const [title, ...lines] = section.trim().split("\n");
              return (
                <section key={title}>
                  <h3>{title}</h3>
                  <p>{lines.join("\n").trim()}</p>
                </section>
              );
            })}
          <h3>软件许可证</h3>
          <p lang="en">{license}</p>
        </details>
      </article>
    </dialog>
  );
}
