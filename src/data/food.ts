import type { Item, Plan } from "../model";
type Mode = Plan["scene"] | "combined";
type Portion = {
  grams: number;
  perKcal?: number;
  minLevel?: Plan["level"];
  modes?: Mode[];
  except?: Mode[];
};
export type Recipe = Pick<Item, "id" | "name" | "cat" | "spec" | "unit" | "note" | "extra"> & {
  grams: number;
  nutrients: [number, number, number, number, number];
  daily: "balance" | Portion[];
  whole?: boolean;
  meal?: "morning" | "snack" | "bowl" | "noodle" | "pulse" | "grain" | "pasta";
};
const staples: Recipe[] = [
  {
    id: "oats",
    meal: "morning",
    name: "原味即食燕麦片",
    cat: "主食",
    spec: "500 g",
    unit: "袋",
    grams: 500,
    nutrients: [379, 13, 6.5, 67, 10],
    daily: [{ grams: 65, perKcal: 2100 }],
    note: "选无糖、包装注明即食的熟燕麦。可配现冲奶粉和水果，断燃料时用安全饮水冲调。",
  },
  {
    id: "pasta",
    meal: "pasta",
    name: "全麦意面",
    cat: "主食",
    spec: "500 g",
    unit: "袋",
    grams: 500,
    nutrients: [352, 14, 3, 73, 9],
    daily: [{ grams: 50, perKcal: 2100 }],
    note: "选细短型以减少煮制时间，搭配番茄和鱼罐头。含小麦，麸质不耐受者需换用合适主食。",
  },
  {
    id: "lentils",
    meal: "pulse",
    name: "去皮红扁豆",
    cat: "蛋白质",
    spec: "500 g",
    unit: "袋",
    grams: 500,
    nutrients: [352, 25, 1, 63, 11],
    daily: [{ grams: 55, perKcal: 2100 }],
    note: "干豆提供蛋白质、铁和纤维。按包装说明彻底煮熟，配富含维生素 C 的果蔬。",
  },
  {
    id: "milk",
    meal: "morning",
    name: "强化脱脂奶粉",
    cat: "蛋白质",
    spec: "400 g",
    unit: "袋",
    grams: 400,
    nutrients: [362, 36, 1, 52, 0],
    daily: [{ grams: 50 }],
    note: "每日约 50 g。优先选强化维生素 D、每 100 g 含钙至少 1,200 mg 的产品。用安全水按标签冲调，现冲现喝。",
  },
  {
    id: "sardines",
    meal: "bowl",
    whole: true,
    name: "带骨沙丁鱼罐头",
    cat: "蛋白质",
    spec: "固形物 100 g",
    unit: "罐",
    grams: 100,
    nutrients: [208, 25, 11, 0, 0],
    daily: [{ grams: 35 }],
    note: "约每三天吃一罐，选低盐油浸型，按沥油后可食部分计算。软骨供钙，鱼肉供维生素 B12 和长链脂肪酸。",
  },
  {
    id: "nuts",
    meal: "snack",
    name: "无盐混合坚果",
    cat: "蛋白质",
    spec: "250 g",
    unit: "袋",
    grams: 250,
    nutrients: [590, 21, 51, 21, 9],
    daily: [{ grams: 30, perKcal: 2100 }],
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
    daily: [{ grams: 25 }],
    note: "选非油炸、无额外加盐的胡萝卜和深绿叶菜等。每天干重 25 g，核实原料鲜重至少 200 g，按要求煮熟。",
  },
  {
    id: "tomato",
    meal: "noodle",
    whole: true,
    name: "原味番茄丁罐头",
    cat: "果蔬",
    spec: "200 g 含汁",
    unit: "罐",
    grams: 200,
    nutrients: [20, 1, 0.2, 4, 1],
    daily: [{ grams: 100 }],
    note: "选无盐、无糖产品，汁水一同入菜。单人可隔天吃一整罐，避免断电时留存开罐剩菜。",
  },
  {
    id: "fruit",
    meal: "snack",
    name: "原汁水果罐头",
    cat: "果蔬",
    spec: "果肉 100 g",
    unit: "罐",
    grams: 100,
    nutrients: [50, 0.5, 0.1, 12, 2],
    daily: [{ grams: 100 }],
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
    daily: [{ grams: 25, perKcal: 2100 }],
    note: "提供能量和必需脂肪酸。买小瓶、避光避热，按开封日期轮换。",
  },
  {
    id: "cocoa",
    meal: "snack",
    name: "黑巧克力",
    cat: "零食",
    spec: "100 g",
    unit: "块",
    extra: true,
    grams: 100,
    nutrients: [598, 8, 43, 46, 11],
    daily: [{ grams: 10, minLevel: 2, except: ["combined", "heat"] }],
    note: "优渥档每日约 10 g，按热量替换部分大米。高温环境易融化，极热与综合方案取消。",
  },
  {
    id: "raisins",
    meal: "morning",
    name: "无添加糖葡萄干",
    cat: "零食",
    spec: "250 g",
    unit: "袋",
    extra: true,
    grams: 250,
    nutrients: [299, 3, 0.5, 79, 4],
    daily: [
      { grams: 30, minLevel: 2, modes: ["combined", "heat"] },
      { grams: 10, minLevel: 1 },
    ],
    note: "拌入燕麦，密封防潮。极热与综合优渥档用额外果干换掉巧克力，随餐吃并注意清洁牙齿。",
  },
];

const rice: Recipe = {
  id: "rice",
  meal: "grain",
  name: "真空包装大米",
  cat: "主食",
  spec: "5 kg",
  unit: "袋",
  grams: 5000,
  nutrients: [365, 7, 0.7, 80, 1],
  daily: "balance",
  note: "按干米计算，补足其余食物之外的目标能量。分袋离地防潮防虫，按餐煮，断电时不留剩饭。",
};

export const recipes: Recipe[] = [rice, ...staples];
export const reserve = {
  kcal: 450,
  days: 3,
  extended: 7,
  modes: ["combined", "war"],
  item: {
    id: "crackers",
    name: "即食压缩饼干",
    cat: "应急口粮",
    spec: "100 g · 450 kcal",
    unit: "包",
    note: "断炊备用干粮，选可直接食用的独立包装，核对过敏原与保质期。战争与综合按 7 天、其余按 3 天另备，最多按计划天数计算。按每包 450 千卡折算，实际按标签调整。首车携带量从中分出，不另加购，不计入常规餐单。",
  },
};
