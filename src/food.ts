import type { Item, Plan } from "./model";

// Weights are edible grams, dry unless specified. Column order matches Item.nut.
type Per100g = [number, number, number, number, number];
type Recipe = Pick<Item, "id" | "name" | "cat" | "unit" | "spec" | "note" | "extra"> & {
  grams: number;
  nutrients: Per100g;
  daily: (p: Plan) => number;
};

const scaled = (g: number) => (p: Plan) => (g * p.kcal) / 2100;
const staples: Recipe[] = [
  {
    id: "oats",
    name: "原味即食燕麦片",
    cat: "主食",
    spec: "500 g",
    unit: "袋",
    grams: 500,
    nutrients: [379, 13, 6.5, 67, 10],
    daily: scaled(65),
    note: "选无糖、包装注明即食的熟燕麦。可配现冲奶粉和水果，断燃料时用安全饮水冲调。",
  },
  {
    id: "pasta",
    name: "全麦意面",
    cat: "主食",
    spec: "500 g",
    unit: "袋",
    grams: 500,
    nutrients: [352, 14, 3, 73, 9],
    daily: scaled(50),
    note: "选细短型以减少煮制时间，搭配番茄和鱼罐头。含小麦，麸质不耐受者需换用合适主食。",
  },
  {
    id: "lentils",
    name: "去皮红扁豆",
    cat: "蛋白质",
    spec: "500 g",
    unit: "袋",
    grams: 500,
    nutrients: [352, 25, 1, 63, 11],
    daily: scaled(55),
    note: "干豆提供蛋白质、铁和纤维。按包装说明彻底煮熟，配富含维生素 C 的果蔬。",
  },
  {
    id: "milk",
    name: "强化脱脂奶粉",
    cat: "蛋白质",
    spec: "400 g",
    unit: "袋",
    grams: 400,
    nutrients: [362, 36, 1, 52, 0],
    daily: () => 50,
    note: "每日约 50 g。优先选强化维生素 D、每 100 g 含钙至少 1,200 mg 的产品。用安全水按标签冲调，现冲现喝。",
  },
  {
    id: "sardines",
    name: "带骨沙丁鱼罐头",
    cat: "蛋白质",
    spec: "固形物 100 g",
    unit: "罐",
    grams: 100,
    nutrients: [208, 25, 11, 0, 0],
    daily: () => 35,
    note: "约每三天吃一罐，选低盐油浸型，按沥油后可食部分计算。软骨供钙，鱼肉供维生素 B12 和长链脂肪酸。",
  },
  {
    id: "nuts",
    name: "无盐混合坚果",
    cat: "蛋白质",
    spec: "250 g",
    unit: "袋",
    grams: 250,
    nutrients: [590, 21, 51, 21, 9],
    daily: scaled(30),
    note: "以杏仁、花生和核桃等搭配。查过敏原和保质期，密封避热，发霉或有哈喇味整包弃用。",
  },
  {
    id: "veg",
    name: "脱水混合蔬菜",
    cat: "果蔬",
    spec: "100 g",
    unit: "袋",
    grams: 100,
    nutrients: [310, 12, 2, 65, 22],
    daily: () => 25,
    note: "选非油炸、无额外加盐的胡萝卜和深绿叶菜等。每天干重 25 g，核实原料鲜重至少 200 g，按要求煮熟。",
  },
  {
    id: "tomato",
    name: "原味番茄丁罐头",
    cat: "果蔬",
    spec: "200 g 含汁",
    unit: "罐",
    grams: 200,
    nutrients: [20, 1, 0.2, 4, 1],
    daily: () => 100,
    note: "选无盐、无糖产品，汁水一同入菜。单人可隔天吃一整罐，避免断电时留存开罐剩菜。",
  },
  {
    id: "fruit",
    name: "原汁水果罐头",
    cat: "果蔬",
    spec: "果肉 100 g",
    unit: "罐",
    grams: 100,
    nutrients: [50, 0.5, 0.1, 12, 2],
    daily: () => 100,
    note: "选无添加糖的橘子、桃等小罐，按果肉净重计算。不能靠罐头推定维生素 C 足够。",
  },
  {
    id: "canola",
    name: "低芥酸菜籽油",
    cat: "油脂调味",
    spec: "500 mL ≈ 460 g",
    unit: "瓶",
    grams: 460,
    nutrients: [884, 0, 100, 0, 0],
    daily: scaled(25),
    note: "提供能量和必需脂肪酸。买小瓶、避光避热，按开封日期轮换。",
  },
  {
    id: "cocoa",
    name: "黑巧克力",
    cat: "零食",
    spec: "100 g",
    unit: "块",
    extra: true,
    grams: 100,
    nutrients: [598, 8, 43, 46, 11],
    daily: (p) => (p.level === 2 && !p.combined && p.scene !== "heat" ? 10 : 0),
    note: "优渥档每日约 10 g，按热量替换部分大米。高温环境易融化，极热与综合方案取消。",
  },
  {
    id: "raisins",
    name: "无添加糖葡萄干",
    cat: "零食",
    spec: "250 g",
    unit: "袋",
    extra: true,
    grams: 250,
    nutrients: [299, 3, 0.5, 79, 4],
    daily: (p) => (p.level ? ((p.combined || p.scene === "heat") && p.level === 2 ? 30 : 10) : 0),
    note: "拌入燕麦，密封防潮。极热与综合优渥档用额外果干换掉巧克力，随餐吃并注意清洁牙齿。",
  },
];

const rice: Recipe = {
  id: "rice",
  name: "真空包装大米",
  cat: "主食",
  spec: "5 kg",
  unit: "袋",
  grams: 5000,
  nutrients: [365, 7, 0.7, 80, 1],
  daily: (p) =>
    (Math.max(
      0,
      p.kcal - staples.reduce((sum, row) => sum + (row.daily(p) * row.nutrients[0]) / 100, 0),
    ) *
      100) /
    rice.nutrients[0],
  note: "按干米计算，补足其余食物之外的目标能量。分袋离地防潮防虫，按餐煮，断电时不留剩饭。",
};

export const reserveDays = (p: Plan) => Math.min(p.days, p.combined || p.scene === "war" ? 7 : 3);
export const crackers: Item = {
  id: "crackers",
  name: "即食压缩饼干",
  cat: "应急口粮",
  spec: "100 g · 450 kcal",
  unit: "包",
  qty: (p) => (reserveDays(p) * p.people * p.kcal) / 450,
  note: "断炊备用干粮，选可直接食用的独立包装，核对过敏原与保质期。战争与综合按 7 天、其余按 3 天另备，最多按计划天数计算。按每包 450 千卡折算，实际按标签调整。首车携带量从中分出，不另加购，不计入常规餐单。",
};
export const food: Item[] = [
  ...[rice, ...staples].map(({ grams, nutrients, daily, ...item }) =>
    Object.assign(item, {
      grams,
      nut: nutrients.map((n) => (n * grams) / 100),
      qty: (p: Plan) => (daily(p) * p.days * p.people) / grams,
    }),
  ),
  {
    id: "iodized-salt",
    name: "加碘食盐",
    cat: "油脂调味",
    spec: "250 g",
    unit: "袋",
    qty: (p) => (2 * p.days * p.people) / 250,
    note: "调味库存按每人每天 2 g 估算。计入所有加工食品后成人每日总盐应少于 5 g，按标签钠量折算并减盐。",
  },
  {
    id: "vitamin-c-food",
    name: "维 C 强化无糖冲饮",
    cat: "果蔬",
    spec: "30 条装",
    unit: "盒",
    qty: (p) => (p.days * p.people) / 30,
    note: "每人每天预留一条，选每条标明约 90 mg 维生素 C、接近零热量的食品。按标签冲调，核对其他强化品，避免重复补充。",
  },
  {
    id: "tea-leaves",
    name: "独立袋泡茶",
    cat: "零食",
    spec: "25 包装",
    unit: "盒",
    extra: true,
    qty: (p) => (p.level ? (p.people * p.days) / 25 : 0),
    note: "每日预留一杯，保留日常习惯。咖啡因敏感者选无咖啡因产品。",
  },
];

export const foodNotes: string[] = [
  "用干重或罐头可食重量估算。按目标热量同比调整谷物、豆类、坚果和油，奶粉、鱼和蔬果保留固定份量，其余热量由谷物组补齐，组内按能量占比轮换。鱼和番茄按整罐安排，具体日期见每日餐单。包装向上取整，多余部分留作周转。若删去巧克力或葡萄干，每少 100 kcal 需补约 28 g 干米。压缩饼干另计。",
  "按 WHO 一般成人膳食参考，蛋白质占能量的 10–15% 通常已足够，1,800 千卡方案因保留奶和鱼约 16%，脂肪约 15–30%，碳水约 45–75%。以 2,100 kcal 为例，按每克 4、9、4 kcal 换算约为 53–79、35–70、236–394 g。纤维至少 25 g，果蔬至少 400 g。核对脱水菜原料鲜重，复水量不能代表营养。",
  "以美国 NIH 参考值核查，19–50 岁成人每日钙 1,000 mg，普通成年男性、女性每日维 C 分别为 90、75 mg。储存和加热会损失维 C。按实物标签核查钙、铁、碘、维 A、D、B12 和叶酸，宏量估算不能证明长期营养齐全。",
  "采购前先试吃并排除过敏原。营养数值参考 USDA 同类食品和示例规格，实际按包装复核。选剩余保质期覆盖计划的批次，先到期先吃。罐头防冻避热，鼓包、渗漏、重度凹陷或喷液均丢弃，勿试味。",
];
export const foodSources: [string, string][] = [
  [
    "FDA · 面粉应充分加热",
    "https://www.fda.gov/food/buy-store-serve-safe-food/handling-flour-safely-what-you-need-know",
  ],
  ["WHO 健康膳食与营养目标", "https://www.who.int/news-room/fact-sheets/detail/healthy-diet"],
  ["USDA 食物成分数据库", "https://fdc.nal.usda.gov/download-datasets/"],
  ["NIH 维生素 C", "https://ods.od.nih.gov/factsheets/VitaminC-consumer/"],
  ["NIH 钙", "https://ods.od.nih.gov/factsheets/Calcium-Consumer/"],
  [
    "USDA 应急食品选择",
    "https://ask.fsis.usda.gov/article/What-foods-should-I-keep-in-my-house-for-emergencies",
  ],
  ["USDA 受损罐头安全", "https://ask.fsis.usda.gov/article/Is-food-in-damaged-cans-dangerous"],
];
