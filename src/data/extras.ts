import type { Supply } from "../rules";
export const extrasData: Supply[] = [
  {
    id: "iodized-salt",
    name: "加碘食盐",
    cat: "油脂调味",
    spec: "250 g",
    unit: "袋",
    note: "调味库存按每人每天 2 g 估算。计入所有加工食品后成人每日总盐应少于 5 g，按标签钠量折算并减盐。",
    rules: [{ basis: "person", period: 250, rate: 2 }],
  },
  {
    id: "vitamin-c-food",
    name: "维 C 强化无糖冲饮",
    cat: "果蔬",
    spec: "30 条装",
    unit: "盒",
    note: "每人每天预留一条，选每条标明约 90 mg 维生素 C、接近零热量的食品。按标签冲调，核对其他强化品，避免重复补充。",
    rules: [{ basis: "person", period: 30 }],
  },
  {
    id: "tea-leaves",
    name: "独立袋泡茶",
    cat: "零食",
    spec: "25 包装",
    unit: "盒",
    extra: true,
    note: "每日预留一杯，保留日常习惯。咖啡因敏感者选无咖啡因产品。",
    rules: [{ basis: "person", period: 25, minLevel: 1 }],
  },
];
