// 每次有不兼容的编号、包装或参考食物变更时，按时间顺序追加一项，已发布的记录不再编辑。
export type Revision = {
  items?: { from: string; to: string; oldSize?: number; newSize?: number }[];
  references?: Record<string, string>;
};
export const revisions: Revision[] = [];

// 无版本与第一版备份的营养数组顺序永久保留。
export const originalKeys = [
  "energy:kcal",
  "protein:g",
  "fat:g",
  "carbs:g",
  "fiber:g",
  "calcium:mg",
  "iron:mg",
  "potassium:mg",
  "sodium:mg",
  "C:mg",
  "A:ugRAE",
  "D:ug",
  "E:mg",
  "B1:mg",
  "B2:mg",
  "B6:mg",
  "B12:ug",
  "folate:ugDFE",
  "magnesium:mg",
  "phosphorus:mg",
  "zinc:mg",
  "copper:mg",
  "selenium:ug",
  "K1:ug",
];
export const nutrientKeys = [...originalKeys];
