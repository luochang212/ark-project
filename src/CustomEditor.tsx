import { plannedPacks, requiredPacks, shortfall } from "./planner";
import { bounds } from "./model";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { validCustom, productKey } from "./archive";
import { FoodFields } from "./FoodFields";
import type { CustomItem, Item, FoodInfo } from "./model";

export function CustomEditor({
  asFood = false,
  plan,
  entry,
  stock,
  items,
  close,
  save,
}: {
  asFood?: boolean;
  plan: { days: number; people: number };
  entry: CustomItem | null;
  stock: number;
  items: Item[];
  close: () => void;
  save: (item: CustomItem, quantity: number | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [quantity, count] = useState(String(stock));
  const [target, aim] = useState(String(entry?.target ?? 0));
  const [food, setFood] = useState<FoodInfo | undefined>(
    entry?.food ?? (asFood ? { grams: 0, daily: 0 } : undefined),
  );
  const [spec, pack] = useState(entry?.spec ?? "");
  const autoSpec =
    !!food &&
    (asFood
      ? !entry || entry.spec === entry.food?.grams + " g"
      : !spec.trim() || spec === entry?.food?.grams + " g");
  const required = requiredPacks(food?.grams ? plannedPacks(food, plan) : 0, Number(target));
  const [error, warn] = useState("");
  const [frozen, freeze] = useState(!!entry?.frozen);
  const [name, rename] = useState(entry?.name ?? "");
  const [unit, measure] = useState(entry?.unit ?? (asFood ? "袋" : "件"));
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="custom-heading" onCancel={close}>
      <article>
        <button className="close" aria-label="关闭" onClick={close}>
          <X />
        </button>
        <div className="item-code">{asFood ? "口粮计划" : "居家盘点"} / 自定义</div>
        <h2 id="custom-heading">
          {asFood ? (entry ? "编辑食品" : "新增食品") : entry ? "编辑物资" : "新增物资"}
        </h2>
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
              food,
              name: name.trim(),
              spec: autoSpec
                ? food.grams + " g"
                : spec.trim() || (food ? food.grams + " g" : "单件"),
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
              (item.unit !== entry.unit ||
                item.spec !== entry.spec ||
                (entry.food && food?.grams !== entry.food.grams)) &&
              (stock || entry.target) &&
              !confirm("规格或单位已改变，请确认已按新规格换算实有库存和目标数量。")
            )
              return;
            save(item, Number(quantity));
          }}
        >
          {!entry && !asFood && (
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
            {asFood ? "食品名称" : "物资名称"}
            <input
              required
              maxLength={40}
              value={name}
              onChange={(e) => rename(e.target.value)}
              placeholder={asFood ? "例如：五香牛肉干" : "例如：备用滤芯"}
            />
          </label>
          {!autoSpec && (
            <label>
              规格
              <input
                maxLength={60}
                value={spec}
                onChange={(e) => pack(e.target.value)}
                placeholder={food ? "可留空，按包装克数生成" : "单件"}
              />
            </label>
          )}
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
              {...bounds.stock}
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
              {...bounds.target}
              name="target"
              value={target}
              onChange={(e) => aim(e.target.value)}
            />
          </label>
          {!asFood && (
            <label>
              <input
                type="checkbox"
                checked={!!food}
                onChange={(e) =>
                  setFood(
                    e.target.checked
                      ? (entry?.food ?? {
                          grams: Number(spec.match(/^([\d.]+) *g$/i)?.[1] ?? 0),
                          daily: 0,
                        })
                      : undefined,
                  )
                }
              />
              登记为食品
            </label>
          )}
          {food && <FoodFields food={food} set={setFood} />}
          <p aria-live="polite">
            <strong>
              {required > 0
                ? "待购 " + shortfall(required, Number(quantity)) + " " + unit
                : "仅登记库存"}
            </strong>{" "}
            {food
              ? "· 全期食用量折算整包，与全家目标取较大值。日均用量留空不进入餐单。"
              : "· 目标为 0 时不列入采购。全家目标固定，不随情境、人数和天数变化。"}
          </p>
          <label>
            <input type="checkbox" checked={frozen} onChange={(e) => freeze(e.target.checked)} />
            冷冻食品
          </label>
          {frozen && (
            <p>
              按冷冻室容量分装，标记日期，持续保持 −18°C
              或更低。断电时尽量不开门，无法确认安全时丢弃。
              {food ? "已填写的每日用量会计入餐单。" : "冷冻食品不抵扣常规口粮。"}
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
              {asFood ? "保存食品" : "保存物资"}
            </button>
          </div>
        </form>
      </article>
    </dialog>
  );
}
