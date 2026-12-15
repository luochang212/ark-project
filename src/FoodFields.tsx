import { bounds } from "./model";
import { useState } from "react";
import type { FoodInfo } from "./model";
import { microNames, units, nutrientRefs } from "./nutrients";
import { macros, references } from "./ration";

const labels = [...macros, ...microNames];
export function FoodFields({ food, set }: { food: FoodInfo; set: (info: FoodInfo) => void }) {
  const [query, search] = useState("");
  const [kj, convert] = useState(false);
  const ref = food.code ? references.get(food.code) : undefined;
  function field(k: number) {
    const value = food.values?.[k];
    const factor = k === 0 && kj ? 4.184 : 1;
    const hint = ref?.values[k];
    return (
      <label key={k}>
        {labels[k]} · {factor === 1 ? units[k] : "kJ"}
        <input
          type="number"
          {...bounds.nutrient}
          step="any"
          inputMode="decimal"
          key={factor}
          defaultValue={value == null ? "" : +(value * factor).toPrecision(12)}
          placeholder={hint == null ? "未知" : "参考 " + +(hint * factor).toPrecision(5)}
          onChange={(e) => {
            const values = food.values?.slice() ?? Array(units.length).fill(null);
            values[k] = e.target.value === "" ? null : Number(e.target.value) / factor;
            set({ ...food, values });
          }}
        />
      </label>
    );
  }
  return (
    <div className="food-fields">
      <label>
        每包装克数
        <input
          type="number"
          {...bounds.grams}
          required
          step="any"
          inputMode="decimal"
          value={food.grams || ""}
          onChange={(e) => set({ ...food, grams: Number(e.target.value) })}
        />
      </label>
      <label>
        每人每日克数
        <input
          type="number"
          {...bounds.daily}
          step="any"
          inputMode="decimal"
          placeholder="留空只备货"
          value={food.daily || ""}
          onChange={(e) => set({ ...food, daily: Number(e.target.value) })}
        />
      </label>
      <details open={!!food.code || !!food.values}>
        <summary>营养信息（选填）</summary>
        <p>每 100 克可食部。填写的数值优先，空白项沿用所选参考值，没有参考值则保留未知。</p>
        {ref ? (
          <div className="templates">
            {ref.name} · FDC {ref.code}
            <button type="button" onClick={() => set({ ...food, code: undefined })}>
              取消关联
            </button>
          </div>
        ) : (
          <>
            <input
              type="search"
              placeholder="搜索同类食品或 FDC 编号"
              aria-label="搜索同类食品"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {query.trim() && (
              <div className="food-results">
                {nutrientRefs
                  .filter((r) => r.name.includes(query.trim()) || r.code.includes(query.trim()))
                  .map((r) => (
                    <button
                      key={r.code}
                      type="button"
                      onClick={() => {
                        set({ ...food, code: r.code });
                        search("");
                      }}
                    >
                      {r.name} · {r.code}
                    </button>
                  ))}
              </div>
            )}
          </>
        )}
        <label>
          <input type="checkbox" checked={kj} onChange={(e) => convert(e.target.checked)} />
          按千焦（kJ）录入热量
        </label>
        {[0, 1, 2, 3, 8].map(field)}
        <details>
          <summary>其他营养素</summary>
          {labels.map((_, i) => (i >= 4 && i !== 8 ? field(i) : null))}
        </details>
      </details>
    </div>
  );
}
