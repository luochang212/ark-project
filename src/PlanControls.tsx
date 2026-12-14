import {
  Snowflake,
  Sun,
  Biohazard,
  ShieldAlert,
  Users,
  CalendarDays,
  Layers,
  Minus,
  Plus,
} from "lucide-react";
import { levels, modes, modeNames, modeOf, switchMode } from "./planner";
import type { Plan } from "./model";
type Props = { p: Plan; set: (next: Plan) => void };
const symbols = [Snowflake, Sun, Biohazard, ShieldAlert, Layers];
export function Counter({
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
        inputMode="numeric"
        min={min}
        max={max}
        defaultValue={value}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        onBlur={(e) => {
          const input = e.currentTarget.valueAsNumber;
          const v = Number.isFinite(input)
            ? Math.max(min, Math.min(max, Math.round(input)))
            : value;
          e.target.value = String(v);
          if (v !== value) on(v);
        }}
      />
      <button aria-label={"增加" + label} disabled={value >= max} onClick={() => on(value + 1)}>
        <Plus />
      </button>
    </div>
  );
}

export function Scenarios({ p, set }: Props) {
  return (
    <div className="scenes">
      {modes.map((scene, j) => {
        const I = symbols[j];
        return (
          <button
            key={scene}
            aria-pressed={modeOf(p) === scene}
            onClick={() => set(switchMode(p, scene))}
          >
            <I />
            {modeNames[j]}
          </button>
        );
      })}
    </div>
  );
}
export function Settings({ p, set }: Props) {
  return (
    <>
      {" "}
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
        <Counter value={p.days} on={(days) => set({ ...p, days })} min={1} max={730} label="天数" />
        <label>
          <Layers />
          生活标准
        </label>
        <div className="segment">
          {levels.map((l, j) => (
            <button
              key={l}
              title={
                [
                  "精简采购品种，保留基本口粮和应急保障",
                  "增加粗粮轮换、日常洗护和床品换洗",
                  "丰富食材轮换，增加舒适寝具、个人洗护和离线娱乐",
                ][j]
              }
              aria-pressed={p.level === j}
              onClick={() => set({ ...p, level: j as Plan["level"] })}
            >
              {l}
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
