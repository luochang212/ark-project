import micros from "./micros.json";
import data from "./nutri-data.json";

// USDA FoodData Central SR Legacy, April 2018. FDC IDs are preserved for traceability.
// https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip
// SHA-256 b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0
// food_nutrient.csv: join fdc_id to food.csv; read amount without re-rounding.
// Nutrient IDs per 100 g: 1008 (kcal), 1003/1004/1005/1079 (g), 1087/1089/1092/1093/1162 (mg).
// Absent records remain null. Links to generic foods are proxies, not product tests.
export const nutrientSource = "https://fdc.nal.usda.gov/download-datasets/";
export const nutrientRefs: { name: string; code: string; values: (number | null)[] }[] = data.map(
  (row) => ({
    name: row.name,
    code: row.code,
    values: [...row.values, ...(micros as Record<string, (number | null)[]>)[row.code]],
  }),
);
export const microNames = [
  "钙",
  "铁",
  "钾",
  "钠",
  "维生素 C",
  "维生素 A",
  "维生素 D",
  "维生素 E",
  "维生素 B1",
  "维生素 B2",
  "维生素 B6",
  "维生素 B12",
  "叶酸",
  "镁",
  "磷",
  "锌",
  "铜",
  "硒",
  "维生素 K1",
];
// Same order as scripts/micros.py, plus the original ten fields.
export const units = [
  "kcal",
  "g",
  "g",
  "g",
  "g",
  "mg",
  "mg",
  "mg",
  "mg",
  "mg",
  "μg RAE",
  "μg",
  "mg",
  "mg",
  "mg",
  "mg",
  "μg",
  "μg DFE",
  "mg",
  "mg",
  "mg",
  "mg",
  "μg",
  "μg",
];
export { nutrientMap } from "./data/references";
