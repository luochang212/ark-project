import { Body3D } from "./Body3D";
import { nutrientSources, per100 } from "./sources";
import { useState } from "react";
import type { Item, Plan } from "./model";

import { units, microNames, nutrientSource } from "./nutrients";
import "./atlas.css";

const topics = [
  [
    "能量",
    "同样的热量，能吃到多少蛋白质？",
    "千卡衡量食物能提供多少能量。每克脂肪约提供 9 千卡，蛋白质和碳水化合物每克各约 4 千卡。",
    "选择蛋白质、脂肪或碳水化合物，可以查看这些营养素分别来自哪些食物。",
  ],
  [
    "蛋白质",
    "主食也能提供蛋白质",
    "蛋白质提供身体修复组织所需的氨基酸。米面每克含的蛋白质比干豆少，但吃得多，合计贡献也可能很大。",
    "把谷物和豆类搭配起来，可以让两者的氨基酸组成互补。",
  ],
  [
    "脂肪",
    "除了炒菜的油，还有哪些脂肪？",
    "脂肪是细胞膜的组成部分，也帮助吸收维生素 A、D、E 和 K。",
    "坚果和鱼也含脂肪。用坚果替换一部分油，即使热量相同，还能多吃到蛋白质和纤维。",
  ],
  [
    "碳水化合物",
    "米饭吃起来不甜，为什么也算碳水？",
    "米面中的淀粉和水果里的糖都属于碳水化合物。淀粉消化后产生葡萄糖，为大脑和肌肉供能。",
    "比较主食时也看看膳食纤维。精白米和燕麦都能供能，保留下来的纤维却不同。",
  ],
  [
    "膳食纤维",
    "为什么要在主食里搭配豆类？",
    "膳食纤维在小肠里不能被完全消化。部分纤维能被肠道菌群利用，另一些帮助维持排便规律。",
    "豆类和全谷物也能提供纤维。只看蔬菜用量，容易漏掉这部分。",
  ],
  [
    "钙",
    "骨骼也是钙的储库",
    "绝大部分钙储存在骨骼和牙齿中。肌肉收缩和神经传递也需要钙，维生素 D 帮助肠道吸收钙。",
    "核对奶粉标签。带骨鱼罐头的钙估算以吃下软骨为前提，去骨产品不能照搬。",
  ],
  [
    "铁",
    "红细胞如何运氧？",
    "铁是血红蛋白的组成部分，帮助红细胞把氧从肺送到组织。植物性食物中的非血红素铁，吸收率受同餐搭配影响。",
    "豆类配富含维生素 C 的蔬果。经期、妊娠等会改变需求，食物含铁量不能预测贫血。",
  ],
  [
    "钾",
    "心肌如何保持节律？",
    "细胞内外的钾浓度差参与神经信号与肌肉收缩，包括心肌收缩。钾和钠共同参与调节体液平衡。",
    "豆类和蔬菜里的部分钾会溶进煮水。把汤倒掉，实际吃到的钾就会比原料估算值少。",
  ],
  [
    "钠",
    "水分如何分布？",
    "肾脏通过尿液调节钠的排出。钠参与维持细胞外液平衡和神经传导。长期摄入过多会增加血压升高的风险。",
    "成人全天钠宜少于 2,000 mg（约 5 g 盐）。这里未计另加食盐和调料，不能把差额当成可加盐量。优先核对罐头标签。",
  ],
  [
    "维生素 C",
    "维生素 C 的估算可靠吗？",
    "维生素 C 帮助合成胶原蛋白，也能促进豆类中铁的吸收。储存和加热会让食物里的维生素 C 减少。",
    "很难单凭果干的重量推算维生素 C 含量。优先查看产品标签。",
  ],
  ...[
    [
      "暗处为什么还能看清？",
      "视网膜感光需要维生素 A，也参与维持上皮组织。",
      "关注胡萝卜等富含类胡萝卜素的食物。这里以视黄醇活性当量比较不同来源。",
    ],
    [
      "钙怎样进入骨骼？",
      "维生素 D 帮助肠道吸收钙，支持骨矿化。皮肤受日光照射也能合成一部分。",
      "核对鱼类和强化奶粉的标签。只计食物中的 D₂ 与 D₃，不含日晒。",
    ],
    [
      "细胞膜如何抵抗氧化？",
      "维生素 E 是脂溶性抗氧化剂。肝脏参与调节血液中的 α-生育酚。",
      "注意坚果和植物油的品种。这里统计 α-生育酚，不能从油脂总量直接推算。",
    ],
    [
      "神经细胞怎样获得能量？",
      "硫胺素参与糖代谢，帮助细胞利用食物中的能量，神经系统也需要它。",
      "比较精制谷物与全谷、豆类的贡献。淘洗与烹煮可能损失部分硫胺素。",
    ],
    [
      "能量转换需要哪些帮手？",
      "核黄素参与多种氧化还原反应，帮助细胞利用脂肪和其他营养物质。",
      "奶类和强化谷物可提供核黄素，储存时注意避光。",
    ],
    [
      "氨基酸如何被利用？",
      "维生素 B6 参与氨基酸代谢、血红蛋白与神经递质的合成。",
      "可从豆类和鱼类等食材获取。蛋白质充足也要单独查看 B6。",
    ],
    [
      "胃和造血有什么关系？",
      "胃产生的内因子帮助回肠吸收维生素 B12，后者参与红细胞形成并维持神经功能。",
      "主要查看鱼类、奶类和明确强化的食品。纯植物口粮尤其需要核对来源。",
    ],
    [
      "为什么细胞分裂需要叶酸？",
      "合成 DNA 需要叶酸，它与维生素 B12 都参与正常造血。",
      "比较豆类和强化谷物，用膳食叶酸当量折算。孕期需求请另行评估。",
    ],
    [
      "肌肉收缩与放松",
      "镁参与能量利用、神经传导和肌肉功能，许多酶的工作也依赖镁。",
      "可对照坚果、豆类和全谷物的贡献。",
    ],
    [
      "从骨矿物到细胞能量",
      "磷参与构成骨骼和牙齿，也是细胞能量载体 ATP 的组成部分。",
      "豆类、奶类和鱼类可提供磷。部分加工食品含磷酸盐，通用数据未必匹配。",
    ],
    [
      "皮肤修复需要哪些元素？",
      "锌参与蛋白质与 DNA 合成，支持伤口愈合和免疫功能。",
      "豆类和全谷中的植酸会影响锌吸收。表中是摄入量，不能等同于吸收量。",
    ],
    [
      "铁如何被调动？",
      "含铜酶参与铁代谢和结缔组织形成。",
      "关注坚果和豆类。本页铜使用毫克，0.9 毫克相当于 900 微克。",
    ],
    [
      "甲状腺与抗氧化防御",
      "含硒蛋白参与甲状腺激素代谢，也参与保护细胞免受氧化损伤。",
      "鱼类、谷物均可能提供硒。土壤差异使同类植物的含硒量有较大波动。",
    ],
    [
      "凝血因子如何发挥作用？",
      "维生素 K 参与正常凝血。这里只统计叶绿醌，即 K1。",
      "绿叶蔬菜是重要来源。K1 不能代表全部维生素 K。",
    ],
  ].map(([title, body, tip], i) => [microNames[i + 5], title, body, tip]),
] as const;

const format = (v: number) => v.toLocaleString("zh-CN", { maximumSignificantDigits: 4 });
export function Atlas({
  p,
  items,
  show,
  percentages,
}: {
  p: Plan;
  items: Item[];
  show: (i: Item) => void;
  percentages: number[];
}) {
  const [index, select] = useState(0);

  const [name, title, body, tip] = topics[index];
  const range = [
    [10, 15],
    [15, 30],
    [45, 75],
  ][index - 1];
  const unit = units[index];
  const { rows, total, missing } = nutrientSources(items, p, index);
  const balanced =
    percentages.some(Boolean) &&
    rows.every(({ item }) => [1, 2, 3].every((k) => per100(item, k) != null));
  const rice = rows.find((r) => r.item.id === "rice")?.item.nut;
  const beans = rows.find((r) => r.item.id === "lentils")?.item.nut;
  const compare = rice && beans && (index === 0 || index === 4);
  const nutrient = index === 4 ? 4 : 1;
  const pepper = index === 9 ? rows.find((r) => r.item.id === "veg")?.value : null;
  return (
    <>
      <div className="atlas" id="atlas">
        <div className="plate">
          <Body3D index={index} select={select} />
        </div>
        <div className="reading">
          <div className="topics">
            {topics.slice(0, 10).map(([label], j) => (
              <button key={label} aria-pressed={index === j} onClick={() => select(j)}>
                {label}
              </button>
            ))}
          </div>
          <select
            className="more-micro"
            aria-label="更多维生素与矿物质"
            value={index >= 10 ? index : ""}
            onChange={(e) => select(+e.target.value)}
          >
            <option value="" disabled>
              更多维生素与矿物质 · 14 项
            </option>
            {topics.slice(10).map(([label], i) => (
              <option key={label} value={i + 10}>
                {label}
              </option>
            ))}
          </select>
          <div aria-live="polite">
            <div className="dose">
              {name} · 每人每日{missing.length ? "已知小计" : index >= 5 ? "估算" : ""}{" "}
              <strong>{missing.length === rows.length ? "未知" : format(total)}</strong> {unit}
              {balanced && index > 0 && index < 4 && (
                <b>供能 {percentages[index - 1].toFixed(1)}%</b>
              )}
            </div>
            {balanced && range && (
              <div className="macro-scale">
                <div>
                  <i style={{ left: range[0] + "%", width: range[1] - range[0] + "%" }} />
                  <b style={{ left: percentages[index - 1] + "%" }} />
                </div>
                <span>0%</span>
                <span>
                  成人参考 {range[0]}–{range[1]}% · 竖线为当前供能比
                </span>
                <span>100%</span>
              </div>
            )}
            <h2>{index === 0 && !compare ? "食物中的能量从哪里来？" : title}</h2>
            <p>{body}</p>
            <p>
              {compare ? (
                <>
                  同样吃 100 千卡，大米提供 {((100 * rice[nutrient]) / rice[0]).toFixed(1)} g{" "}
                  {topics[nutrient][0]}，红扁豆提供{" "}
                  {((100 * beans[nutrient]) / beans[0]).toFixed(1)} g。
                </>
              ) : pepper != null ? (
                <>
                  脱水混合蔬菜按冻干红甜椒估算，实际含量要看配料和标签。扣除这项估算，其余食材已知合计约{" "}
                  {format(total - pepper)} mg。
                </>
              ) : (
                tip
              )}
            </p>
          </div>
          {balanced && index === 0 && (
            <div className="energy-ratio">
              <b>三大营养素供能比</b>
              <div aria-hidden="true">
                {percentages.map((pct, i) => (
                  <i key={i} style={{ width: pct + "%" }} />
                ))}
              </div>
              <div>
                {percentages.map((pct, i) => (
                  <button key={i} onClick={() => select(i + 1)}>
                    <i aria-hidden="true" />
                    {["蛋白质", "脂肪", "碳水"][i]} {pct.toFixed(1)}%
                  </button>
                ))}
              </div>
            </div>
          )}
          <b>{rows.length ? "主要来源 · 日均用量与贡献占比" : "尚未安排口粮"}</b>
          {rows.length > 0 && (
            <small>
              　已统计 {rows.length - missing.length} / {rows.length} 种
            </small>
          )}
          {rows
            .filter((r) => r.value)
            .slice(0, 3)
            .map(({ item, value, grams }) => (
              <button className="contribution" key={item.id} onClick={() => show(item)}>
                <span>
                  {item.name}
                  <small>{format(grams)} g</small>
                </span>
                <span>
                  {format(value!)} {unit} · {((value! / total) * 100).toFixed(1)}%
                </span>
                <i style={{ width: (value! / total) * 100 + "%" }} />
              </button>
            ))}
          {(index >= 5 || missing.length > 0) && (
            <small>
              按标签和参考数据计算，占比只计已知量，未扣储存和烹调损失。
              {missing.length
                ? "缺数据，未计入：" + missing.map((r) => r.item.name).join("、")
                : ""}
            </small>
          )}
        </div>
      </div>
      <details className="trace">
        <summary>参考资料与适用范围 · 模型署名</summary>
        <p>
          3D 模型来自 Marrow、Z-Anatomy（Gauthier Kervyn 及贡献者）和 BodyParts3D（© DBCLS,
          Japan）。本项目按营养主题选取、合并、量化和重新着色。改编模型按 CC BY-SA 4.0
          共享。仅作教学示意，器官与营养素的关联为举例。
        </p>
        <a href="https://marrow.akhan.me/credits/" target="_blank" rel="noreferrer">
          上游模型署名与许可 ↗
        </a>
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
          CC BY-SA 4.0 ↗
        </a>
        <a href="https://ods.od.nih.gov/factsheets/list-all/" target="_blank" rel="noreferrer">
          美国国立卫生研究院 · 营养素资料库 ↗
        </a>
        <p>
          干货按干重、罐头按可食重量计算。仅统计常规口粮，按全期实际计划食用量平均到每人每天，不计整包采购余量和断炊储备。供能比按蛋白质、脂肪和碳水每克
          4、9、4
          千卡折算后归一化。参考值用于一般健康成人的膳食规划，需结合全天所有饮食判断。图中仅举例说明关联，同一营养素可作用于多个系统。钙、铁和维生素
          C 需求随年龄、性别及生理阶段变化。未统计的营养素无法据此判断是否充足。
        </p>
        {[
          [
            "世界卫生组织 · 健康饮食与成人参考量",
            "https://www.who.int/news-room/fact-sheets/detail/healthy-diet",
          ],
          [
            "NIDDK · 消化与吸收",
            "https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works",
          ],
          [
            "NIDDK · 肾脏与矿物质平衡",
            "https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work",
          ],
          ["NHLBI · 心脏与循环", "https://www.nhlbi.nih.gov/health/heart"],
          [
            "NEI · 眼睛与视觉",
            "https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work",
          ],
          ["Endotext · 人体能量消耗", "https://www.ncbi.nlm.nih.gov/books/NBK278963/"],
          ["USDA · 食物成分数据库（SR Legacy）", nutrientSource],
          ...["Calcium", "Iron", "VitaminC", "Potassium"].map((key, i) => [
            "美国国立卫生研究院 · " + ["钙", "铁", "维生素 C", "钾"][i],
            "https://ods.od.nih.gov/factsheets/" + key + "-Consumer/",
          ]),
        ].map(([label, url]) => (
          <a href={url} key={url} target="_blank" rel="noreferrer">
            {label} ↗
          </a>
        ))}
      </details>
    </>
  );
}
