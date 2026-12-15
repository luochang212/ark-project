import { validMix } from "./ration";
import { useState } from "react";
import { Download, Upload, ChevronRight } from "lucide-react";
import { tasks } from "./home";
import { amount, catalog, scenes, modes } from "./planner";
import { medicineIds, type Item, type Plan } from "./model";
type Data = { version?: number; p: Plan; stock: Record<string, number> };
const range = (x: number, min: number, max: number) => Number.isInteger(x) && x >= min && x <= max;
export function valid(data: Data) {
  // Accept legacy unversioned saves, but never silently downgrade a newer schema.
  if (!data || (data.version !== undefined && data.version !== 1)) return false;
  const { p, stock } = data;
  return (
    p &&
    validMix(p) &&
    scenes.includes(p.scene) &&
    (p.combined === undefined || typeof p.combined === "boolean") &&
    (!p.combined || p.scene === "cold") &&
    (p.targets === undefined ||
      (p.targets &&
        typeof p.targets === "object" &&
        !Array.isArray(p.targets) &&
        Object.entries(p.targets).every(
          ([k, v]) => modes.some((mode) => mode === k) && range(v, 1800, 3500),
        ))) &&
    (p.medicineBoxes === undefined ||
      (p.medicineBoxes !== null &&
        typeof p.medicineBoxes === "object" &&
        !Array.isArray(p.medicineBoxes) &&
        Object.entries(p.medicineBoxes).every(
          ([id, n]) => medicineIds.some((key) => key === id) && range(n, 0, 9999999),
        ))) &&
    range(p.people, 1, 50) &&
    range(p.days, 1, 730) &&
    range(p.level, 0, 2) &&
    range(p.kcal, 1800, 3500) &&
    (p.fresh === undefined || typeof p.fresh === "boolean") &&
    stock &&
    typeof stock === "object" &&
    !Array.isArray(stock) &&
    Object.entries(stock).every(
      // Retired or renamed ids stay in the save without being credited, so a catalog
      // change never turns an existing save into an unreadable one.
      ([, n]) => range(n, 0, 9999999),
    )
  );
}
function download(text: string, label: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = label + "-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function HomePage({
  p,
  stock,
  restore,
  setFresh,
  blocked,
  denied,
  original,
  show,
}: {
  p: Plan;
  stock: Data["stock"];
  blocked: boolean;
  denied: boolean;
  original?: string | null;
  restore: (data: Data) => boolean;
  setFresh: (fresh: boolean) => void;
  show: (i: Item) => void;
}) {
  const [message, notify] = useState("");
  async function load(file: File) {
    try {
      const data = JSON.parse(await file.text());
      // 旧存档与"下载异常原存档"没有 version 字段，结构校验通过即可恢复。
      if (!valid(data)) throw Error();
      if (confirm("用备份中的方案与库存覆盖当前数据？")) {
        notify(restore(data) ? "已恢复备份" : "已恢复到当前页面，但保存失败，请立即下载备份。");
      }
    } catch {
      notify("无法识别备份，原库存已保留。");
    }
  }
  return (
    <>
      <section className="article homeintro">
        <div>
          <h2>从出门到安顿</h2>
          <p>核对家中已有物品，点击条目登记库存。这里的数量与采购清单同步。</p>
        </div>
        <label>
          <input type="checkbox" checked={!!p.fresh} onChange={(e) => setFresh(e.target.checked)} />
          加入首周鲜食
        </label>
      </section>
      <div className="tasks">
        {tasks.map(([title, ids]) => {
          const items = ids
            .map((id) => catalog.find((i) => i.id === id)!)
            .filter((i) => amount(i, p));
          const short = (i: Item) => Math.max(0, amount(i, p) - (stock[i.id] || 0));
          return (
            <section key={title}>
              <h3>
                {title}
                <small>
                  {items.length
                    ? items.filter((i) => !short(i)).length + " / " + items.length
                    : "未启用"}
                </small>
              </h3>
              {title === "首周鲜食" && (
                <p>
                  有可靠储存条件再选购。仅估算前 {Math.min(7, p.days)}{" "}
                  天，按新鲜程度分批购买，不抵扣长期口粮。
                </p>
              )}
              {items.map((i) => (
                <button className="detail" key={i.id} onClick={() => show(i)}>
                  {i.name}
                  <span>
                    {short(i) ? "缺 " + short(i) + " " + i.unit : "已备齐"} <ChevronRight />
                  </span>
                </button>
              ))}
            </section>
          );
        })}
        <section>
          <h3>数据与设备</h3>
          {blocked ? (
            <p role="alert">
              无法读取原存档，已暂停自动保存。当前方案从默认值开始。恢复有效 JSON
              备份后会覆盖原存档并尝试重新保存。
            </p>
          ) : denied ? (
            <p role="alert">
              浏览器禁止访问本地存储，本次修改不会保存。请下载备份，或改用允许存储的浏览器。
            </p>
          ) : (
            <p>数据保存在当前浏览器。换设备或网站地址前先备份，导入后可继续盘点。</p>
          )}
          {original != null && (
            <button className="detail" onClick={() => download(original, "方舟计划-异常原存档")}>
              下载异常原存档 <Download />
            </button>
          )}
          <button
            className="detail"
            onClick={() => download(JSON.stringify({ version: 1, p, stock }), "方舟计划")}
          >
            下载备份 <Download />
          </button>
          <label className="restore">
            恢复 JSON 备份 <Upload />
            <input
              type="file"
              accept=".json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void load(f);
                e.target.value = "";
              }}
            />
          </label>
          <p role="status">{message}</p>
          <a href="https://www.luochang.ink/posts/inventory_list/" target="_blank" rel="noreferrer">
            参考原文 · 居家物资清单 ↗
          </a>
        </section>
      </div>
    </>
  );
}
