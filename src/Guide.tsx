import { Fragment, type ReactNode } from "react";
import { amount, catalog, names, scenes, type calculate } from "./planner";
import { medicineIds, type Plan, type Item } from "./model";
import { foodSources } from "./food";
import { bucketLiters, emergencySteps, personalMedicine, gearNotes, gearSources } from "./gear";
import "./guide.css";

export function EmergencyCard() {
  return (
    <section className="emergency-card">
      <h3>急救速查 · 中国大陆 120</h3>
      {emergencySteps.map(([title, text]) => (
        <p key={title}>
          <strong>{title}　</strong>
          {text}
        </p>
      ))}
    </section>
  );
}

const chapters = ["急救速查", "出发判断", "分批备水", "抵达与轮换", "家庭药箱"];
function Chapter({ index, children }: { index: number; children: ReactNode }) {
  return (
    <section className="article chapter" id={`chapter-${index}`} tabIndex={-1}>
      <h2>
        <small>0{index + 1}</small>
        {chapters[index]}
        {index === 0 && " · 中国大陆 120"}
      </h2>
      {children}
    </section>
  );
}

export function Guide({
  p,
  plan,
  have,
  show,
}: {
  p: Plan;
  plan: ReturnType<typeof calculate>;
  have: (i: Item) => number;
  show: (i: Item) => void;
}) {
  const { need, water } = plan;
  return (
    <div className="guide">
      <nav aria-label="指南目录">
        {chapters.map((title, index) => (
          <button
            key={title}
            onClick={() => {
              const target = document.getElementById(`chapter-${index}`);
              target?.focus({ preventScroll: true });
              target?.scrollIntoView();
            }}
          >
            <small>0{index + 1}</small>
            {title}
          </button>
        ))}
      </nav>
      <div>
        <Chapter index={0}>
          <dl>
            {emergencySteps.map(([title, text]) => (
              <Fragment key={title}>
                <dt>{title}</dt>
                <dd>{text}</dd>
              </Fragment>
            ))}
          </dl>
        </Chapter>
        <Chapter index={1}>
          <dl>
            <dt>是否出发</dt>
            <dd>
              先查当地避险指令、道路和目的地。要求就地避险或路况不明时，暂停采购。收到撤离指令时按指定路线行动，别等物资备齐。
            </dd>
            <dt>谁负责联络</dt>
            <dd>
              写下家人电话、会合点和报平安时间，约定失联后的备用地点。指定专人协助老人和行动不便者。
            </dd>
            <dt>能否安置</dt>
            <dd>
              向接应人确认水源、卫生设施、烹饪能源和补给渠道。把缺项和备用安置点写在纸质地图上。
            </dd>
          </dl>
          {(p.combined ? scenes : [p.scene]).map((scene) => (
            <div key={scene}>
              <h3>{names[scenes.indexOf(scene)]} · 应对要点</h3>
              {gearNotes[scene].map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
          ))}
        </Chapter>
        <Chapter index={2}>
          <p>每桶 {bucketLiters} L，按整桶向上取整。各阶段为累计需求，取对应天数查看即可。</p>
          <div className="stats">
            {[...new Set([Math.min(3, p.days), Math.min(14, p.days), p.days])].map((d) => {
              const buckets = amount(
                catalog.find((i) => i.id === "water")!,
                { ...p, days: d },
              );
              return (
                <div key={d}>
                  累计 {d} 天<h2>{buckets} 桶</h2>扣除已有还差{" "}
                  {Math.max(0, buckets - have(catalog.find((i) => i.id === "water")!))} 桶
                </div>
              );
            })}
          </div>
          <p>
            每人每天按 {p.combined || p.scene === "heat" ? 6 : 4} L
            预算饮用、烹饪和刷牙用水，并非建议喝水量。连同洗涤、如厕等生活用水，按每人每日 15 L
            起算，全期至少 {15 * p.days * p.people} L。高温或特殊需求应再评估。
          </p>

          <p>
            全期包装水约 {water}{" "}
            千克，未含容器及额外生活用水。按车辆额定载荷扣除乘员和行李，固定重物，超重时分批运输或安排配送。
          </p>
          <h3>水源中断时</h3>
          <p>
            先用密封包装水，按当地供水部门通知判断自来水能否用于做饭和刷牙。怀疑燃油或有毒化学品污染时，煮沸也无法保证安全，改用其他安全水源。
            <a
              href="https://www.cdc.gov/water-emergency/about/index.html"
              target="_blank"
              rel="noreferrer"
            >
              美国疾控中心 · 应急用水 ↗
            </a>
          </p>
        </Chapter>
        <Chapter index={3}>
          <dl>
            <dt>抵达当天</dt>
            <dd>
              向家人报平安。确认安全水源和住宿条件，把常用药、照明和联络卡放在全家都知道的位置。
            </dd>
            <dt>每天交接</dt>
            <dd>
              记录饮水余量、开封日期和下次补给时间。优先使用临期物资。不能开火时单独清点即食储备，浏览餐单不会自动扣库存。
            </dd>
            <dt>每月复查</dt>
            <dd>
              检查受潮、虫害、包装破损和电池状态，核对处方余量与续方日期。人员或补给周期变化后重新核算缺口。
            </dd>
            <dt>同步库存</dt>
            <dd>
              点物资名登记实有数量。采购清单勾选表示备齐，本次勾选可撤回。库存跨情境共享，仅保存在当前浏览器，定期到居家盘点下载备份。
            </dd>
          </dl>
        </Chapter>
        <Chapter index={4}>
          <h3>成人 · 先核对个人处方</h3>
          {personalMedicine.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <h3>常见症状 · 按需备药</h3>
          <p>
            以下盒数仅作起点，不代表全期用量。按家庭人数、实际包装、既往用量和补给间隔调整。点药名修改全家目标，设为
            0 即从采购清单移除，已有库存保留。
          </p>
          <p>
            按说明书用药，保留原包装并检查有效期。孕哺期、有慢病或正在服药，先请医生或药师核对禁忌与相互作用。
          </p>
          {medicineIds.map((id) => {
            const i = catalog.find((entry) => entry.id === id)!;
            return (
              <div key={id}>
                <button className="detail" onClick={() => show(i)}>
                  {i.name}
                  <span>
                    目标 {need(i)} 盒 · 已有 {have(i)} 盒 ›
                  </span>
                </button>
                <p>{i.note}</p>
              </div>
            );
          })}
          <p>
            <strong>小伤口与皮肤感染　</strong>
            {catalog.find((i) => i.id === "dressings")!.note}
          </p>
          <details className="sources">
            <summary>为什么这样选药？</summary>
            <p>
              中国成人入户调查中，18–65 岁人群一年内原发性头痛患病率为
              23.8%。普通感冒也可出现发热和疼痛，优先核对一种单方药。高温暴露后意识异常应立即呼救并降温，不能等退热药起效。
            </p>
            <p>
              中国社区调查中，25–44 岁人群急性胃肠炎约每人每年 0.30 次，45–64 岁约 0.23
              次。断水时补液和安全水尤其重要。2018–2019 年中国成人过敏性鼻炎症状患病率为
              8.1%，是否备药更取决于个人病史和季节。
            </p>
            <p>
              这些调查的年龄和观察期不同，不能直接推算个人在灾害中的发病概率或用药盒数。下方研究依据列出原始资料。
            </p>
          </details>
          <details className="sources">
            <summary>研究依据 · 联网访问</summary>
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
          </details>
        </Chapter>
      </div>
    </div>
  );
}
