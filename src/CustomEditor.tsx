import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { validCustom, productKey } from "./archive";
import type { CustomItem, Item } from "./model";

export function CustomEditor({
  entry,
  stock,
  items,
  close,
  save,
}: {
  entry: CustomItem | null;
  stock: number;
  items: Item[];
  close: () => void;
  save: (item: CustomItem, quantity: number | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [quantity, count] = useState(String(stock));
  const [target, aim] = useState(String(entry?.target ?? 0));
  const [error, warn] = useState("");
  const [frozen, freeze] = useState(!!entry?.frozen);
  const [name, rename] = useState(entry?.name ?? "");
  const [spec, pack] = useState(entry?.spec ?? "");
  const [unit, measure] = useState(entry?.unit ?? "件");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="custom-heading" onCancel={close}>
      <article>
        <button className="close" aria-label="关闭" onClick={close}>
          <X />
        </button>
        <div className="item-code">居家盘点 / 自定义</div>
        <h2 id="custom-heading">{entry ? "编辑物资" : "新增物资"}</h2>
        <form
          className="custom-form"
          onSubmit={(e) => {
            e.preventDefault();

            const id =
              entry?.id ??
              "custom-" +
                Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
                  n.toString(16).padStart(2, "0"),
                ).join("");
            const item = {
              id,
              name: name.trim(),
              spec: spec.trim() || "单件",
              unit: unit.trim(),
              frozen,
              target: Number(target),
            };
            if (!validCustom(item))
              return warn("请填写名称和单位，名称、规格和单位不能以 =、+、- 或 @ 开头。");
            if (items.some((i) => i.id !== id && productKey(i) === productKey(item)))
              return warn("已有同名同规格物资，请修改规格或直接更新原库存。");
            if (
              entry &&
              (item.unit !== entry.unit || item.spec !== entry.spec) &&
              (stock || entry.target) &&
              !confirm("规格或单位已改变，请确认已按新规格换算实有库存和目标数量。")
            )
              return;
            save(item, Number(quantity));
          }}
        >
          {!entry && (
            <div className="templates">
              快速填写{" "}
              {["冷冻猪肉", "冷冻猪肉馅", "冷冻鸡腿"].map((label) => (
                <button
                  type="button"
                  key={label}
                  onClick={() => {
                    rename(label);
                    pack("500 g");
                    measure("包");
                    freeze(true);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <label>
            物资名称
            <input
              required
              maxLength={40}
              value={name}
              onChange={(e) => rename(e.target.value)}
              placeholder="例如：备用滤芯"
            />
          </label>
          <label>
            规格
            <input
              maxLength={60}
              value={spec}
              onChange={(e) => pack(e.target.value)}
              placeholder="单件"
            />
          </label>
          <label>
            单位
            <input required maxLength={6} value={unit} onChange={(e) => measure(e.target.value)} />
          </label>
          <label>
            实有库存
            <input
              required
              type="number"
              inputMode="numeric"
              min={0}
              max={9999999}
              name="quantity"
              value={quantity}
              onChange={(e) => count(e.target.value)}
            />
          </label>
          <label>
            全家目标
            <input
              required
              type="number"
              inputMode="numeric"
              min={0}
              max={9999999}
              name="target"
              value={target}
              onChange={(e) => aim(e.target.value)}
            />
          </label>
          <p aria-live="polite">
            <strong>
              {Number(target) > 0
                ? "待购 " + Math.max(0, Number(target) - Number(quantity)) + " " + unit
                : "仅登记库存"}
            </strong>{" "}
            · 目标为 0 时不列入采购。全家目标固定，不随情境、人数和天数变化。
          </p>
          <label>
            <input type="checkbox" checked={frozen} onChange={(e) => freeze(e.target.checked)} />
            冷冻食品
          </label>
          {frozen && (
            <p>
              按冷冻室容量分装，标记日期，持续保持 −18°C
              或更低。断电时尽量不开门，无法确认安全时丢弃。冷冻食品不抵扣常规口粮。
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="custom-actions">
            {entry && (
              <button
                type="button"
                onClick={() => {
                  if (confirm("删除「" + entry.name + "」及其库存和采购目标？此操作无法撤销。"))
                    save(entry, null);
                }}
              >
                删除物资
              </button>
            )}
            <button className="btn" type="button" onClick={close}>
              取消
            </button>
            <button className="btn" type="submit">
              保存物资
            </button>
          </div>
        </form>
      </article>
    </dialog>
  );
}
