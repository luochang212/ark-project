import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Layers,
  ChevronDown,
  Maximize,
  Minimize,
  RotateCcw,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createBody } from "./anatomy";
const regions: Record<number, string> = {
  1: "肌肉",
  3: "大脑",
  4: "肠道",
  5: "骨骼",
  6: "动脉",
  7: "心脏",
  8: "肾脏",
  10: "眼睛",
  12: "肝脏",
  16: "胃",
  18: "胰腺",
  25: "肺",
  26: "静脉",
};
const descriptions: Record<number, string> = {
  1: "骨骼肌收缩带动身体运动，日常更新需要氨基酸。",
  3: "脑组织不断消耗能量。一般膳食条件下，葡萄糖是主要燃料。",
  4: "小肠吸收大部分营养，大肠回收水分，菌群能发酵部分纤维。",
  5: "骨骼支撑身体，也是钙的储库。摄入量不能直接换算成骨量。",
  6: "动脉把血液从心脏送出。红细胞依靠含铁的血红蛋白运输氧。",
  7: "心脏位于两肺之间。钾参与心肌细胞的电活动。",
  8: "肾脏过滤血液，调节水分以及钠、钾等矿物质的平衡。",
  10: "视网膜把光转成神经信号，正常视觉需要维生素 A。",
  12: "肝脏制造胆汁帮助消化脂肪，还会处理从小肠吸收的营养。",
  16: "胃酸帮助食物释放 B12，胃产生的内因子帮助回肠吸收它。",
  18: "胰腺向小肠输送消化酶，帮助分解碳水化合物、脂肪和蛋白质。",
  25: "氧在肺部进入血液，再由红细胞中的血红蛋白运往组织。",
  26: "静脉把血液带回心脏。肺静脉将富氧血液从肺送回左心房。",
};
const related = [0, 1, 12, 3, 4, 5, 6, 7, 8, 5, 10, 5, 12, 3, 10, 1, 16, 6, 1, 5, 1, 6, 12, 6];
const systems = ["肌肉层", "骨架", "内脏", "循环"];
const menus = [[1], [5], [3, 10, 25, 7, 12, 16, 18, 8, 4], [6, 7, 26]];
export function Body3D({ index, select }: { index: number; select: (i: number) => void }) {
  const viewer = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  function dismiss() {
    setOpen(false);
    toggle.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!picker.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") dismiss();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const [full, setFull] = useState(false);
  const [notice, message] = useState("");
  const [tilt, pitch] = useState(0);
  function incline(value: number) {
    pitch(Math.min(1.22, Math.max(-1.22, value)));
  }
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === viewer.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<Awaited<ReturnType<typeof createBody>> | null>(null);
  const drag = useRef<{ x: number; y: number; tilt: number; angle: number; moved: boolean } | null>(
    null,
  );
  const [angle, rotate] = useState(0);
  const [ready, loaded] = useState(false);
  const [zoom, magnify] = useState(1);
  const [solo, isolate] = useState(false);
  const [manual, override] = useState<{ index: number; layer: number; id: number } | null>(null);
  if (manual && manual.index !== index) {
    override(null);
    isolate(false);
    magnify(1);
  }
  const focus = manual?.id ?? related[index];
  const layer = manual?.layer ?? (focus === 5 ? 1 : focus === 1 ? 0 : 2);
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (open && !full) panel.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [open, layer, full]);
  function choose(id: number) {
    const topic = id === 26 || id === 25 ? 6 : id === 18 ? 3 : id;
    override({ index: topic, layer, id });
    select(topic);
    if (id === 10 || id === 3) magnify(2);
    else if (zoom === 2) magnify(1);
  }
  function reset() {
    rotate(0);
    pitch(0);
    magnify(1);
    override({ index, layer: 2, id: 0 });
    isolate(false);
    message("");
  }
  const changed = angle !== 0 || tilt !== 0 || zoom !== 1 || layer !== 2 || !!focus;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    createBody(canvas.current!)
      .then((model) => {
        if (cancelled) {
          model.dispose();
          return;
        }
        view.current = model;
        loaded(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      view.current?.dispose();
      view.current = null;
    };
  }, []);
  const [size, resized] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(() => resized((n) => n + 1));
    observer.observe(canvas.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!ready) return;
    const frame = requestAnimationFrame(() =>
      view.current?.draw(angle, zoom, layer, focus, solo, tilt),
    );
    return () => cancelAnimationFrame(frame);
  }, [angle, zoom, layer, focus, ready, solo, tilt, size]);
  if (failed) return <p role="status">3D 模型加载失败，仍可选择营养素查看分析。</p>;
  return (
    <div className="viewer" ref={viewer}>
      <div className="volume">
        <canvas
          aria-label="三维人体，拖动或用方向键旋转，按 Home 复位"
          tabIndex={0}
          onKeyDown={(e) => {
            switch (e.key) {
              case "ArrowLeft":
                rotate(angle - Math.PI / 4);
                break;
              case "ArrowRight":
                rotate(angle + Math.PI / 4);
                break;
              case "ArrowUp":
                incline(tilt + 0.24);
                break;
              case "ArrowDown":
                incline(tilt - 0.24);
                break;
              case "Home":
                reset();
                break;
              default:
                return;
            }
            e.preventDefault();
          }}
          width="720"
          height="1080"
          ref={canvas}
          onPointerDown={(e) => {
            if (open) return;
            drag.current = { x: e.clientX, y: e.clientY, tilt, angle, moved: false };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const start = drag.current;
            if (!start) return;
            const dx = e.clientX - start.x;
            const dy = e.clientY - start.y;
            if (Math.hypot(dx, dy) > 3) start.moved = true;
            if (start.moved && (full || e.pointerType === "mouse"))
              incline(start.tilt + dy * 0.008);
            if (start.moved) rotate(start.angle + dx * 0.017);
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onPointerUp={(e) => {
            const start = drag.current;
            drag.current = null;
            if (!start || start.moved) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const id = view.current?.pick(
              (e.clientX - rect.left) / rect.width,
              (e.clientY - rect.top) / rect.height,
            );
            if (id) choose(id);
          }}
        />
        <div className="atlas-picker" ref={picker}>
          <button
            ref={toggle}
            aria-label="图谱设置"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <Layers size={16} />
            {systems[layer]}
            <ChevronDown size={14} />
          </button>
          {open && (
            <div
              ref={panel}
              className="atlas-menu"
              role="group"
              aria-label="图谱选项"
              onKeyDown={(event) => {
                if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(event.key))
                  return;
                const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
                const current = buttons.indexOf(event.target as HTMLButtonElement);
                if (current < 0) return;
                event.preventDefault();
                const forward = event.key === "ArrowDown" || event.key === "ArrowRight";
                const step = forward ? 1 : -1;
                let next = (current + step + buttons.length) % buttons.length;
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  const origin = buttons[current];
                  while (buttons[next].offsetTop === origin.offsetTop)
                    next = (next + step + buttons.length) % buttons.length;
                  const row = buttons.filter(
                    (button) => button.offsetTop === buttons[next].offsetTop,
                  );
                  const distance = (button: HTMLButtonElement) =>
                    Math.abs(
                      button.offsetLeft +
                        button.offsetWidth / 2 -
                        origin.offsetLeft -
                        origin.offsetWidth / 2,
                    );
                  row.reduce((a, b) => (distance(a) < distance(b) ? a : b)).focus();
                } else buttons[next].focus();
              }}
            >
              <div className="atlas-options" role="group" aria-label="图层">
                <b>图层</b>
                {systems.map((name, i) => (
                  <button
                    key={name}
                    aria-pressed={layer === i}
                    onClick={() => {
                      if (i === layer) return;
                      override({ index, layer: i, id: 0 });
                      isolate(false);
                      magnify(i === 2 ? 1 : 0);
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <div className="atlas-options organs" role="group" aria-label="部位">
                <b>部位</b>
                {menus[layer].map((id) => (
                  <button
                    key={id}
                    aria-pressed={focus === id}
                    onClick={() => {
                      choose(id);
                      dismiss();
                    }}
                  >
                    {regions[id]}
                  </button>
                ))}
              </div>
              <div className="atlas-options framing" role="group" aria-label="取景">
                <b>取景</b>
                {["全身", "躯干", "头部", "胸部", "腹部"].map((name, i) => (
                  <button
                    key={name}
                    aria-pressed={!solo && zoom === i}
                    onClick={() => {
                      magnify(i);
                      isolate(false);
                      dismiss();
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <div className="atlas-options steering" role="group" aria-label="调整角度">
                <button
                  aria-label="向左旋转"
                  title="向左旋转"
                  onClick={() => rotate(angle - Math.PI / 4)}
                >
                  <ArrowLeft size={16} />
                </button>
                <button aria-label="俯视人体" title="俯视" onClick={() => incline(tilt + 0.24)}>
                  <ArrowUp size={16} />
                </button>
                <button aria-label="仰视人体" title="仰视" onClick={() => incline(tilt - 0.24)}>
                  <ArrowDown size={16} />
                </button>
                <button
                  aria-label="向右旋转"
                  title="向右旋转"
                  onClick={() => rotate(angle + Math.PI / 4)}
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="atlas-tools">
          {changed && (
            <button aria-label="复位" title="复位" onClick={reset}>
              <RotateCcw size={16} />
            </button>
          )}
          {document.fullscreenEnabled && (
            <button
              aria-label={full ? "退出全屏" : "全屏"}
              title={full ? "退出全屏" : "全屏"}
              onClick={async () => {
                message("");
                try {
                  if (full) await document.exitFullscreen();
                  else await viewer.current?.requestFullscreen();
                } catch {
                  message("浏览器未允许全屏");
                }
              }}
            >
              {full ? <Minimize size={17} /> : <Maximize size={17} />}
            </button>
          )}
        </div>
        {focus > 0 && (
          <button className="atlas-solo" aria-pressed={solo} onClick={() => isolate(!solo)}>
            {solo ? "返回图层" : "单独查看"} · {regions[focus]}
          </button>
        )}
      </div>
      <small aria-live="polite">
        {notice ||
          (!ready ? "模型加载中" : descriptions[focus]) ||
          (full ? "上下拖动改变视角 · 横拖旋转" : "横拖旋转 · 点选结构查看营养关联")}
      </small>
    </div>
  );
}
