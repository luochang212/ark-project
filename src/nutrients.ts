import data from "./nutri-data.json";

// USDA FoodData Central SR Legacy, April 2018. FDC IDs are preserved for traceability.
// https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip
// SHA-256 b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0
// food_nutrient.csv: join fdc_id to food.csv; read amount without re-rounding.
// Nutrient IDs per 100 g: 1008 (kcal), 1003/1004/1005/1079 (g), 1087/1089/1092/1093/1162 (mg).
// Absent records remain null. Links to generic foods are proxies, not product tests.
export const nutrientSource = "https://fdc.nal.usda.gov/download-datasets/";
export const nutrientRefs: { name: string; code: string; values: (number | null)[] }[] = data;
export const nutrientMap: Record<string, string> = {
  rice: "169756",
  oats: "173904",
  pasta: "169738",
  lentils: "174284",
  milk: "171272",
  sardines: "175139",
  nuts: "170585",
  veg: "169373",
  tomato: "170138",
  fruit: "174668",
  canola: "172336",
  cocoa: "170273",
  raisins: "168165",
  millet: "169702",
  buckwheat: "170286",
  barley: "170284",
  flour: "169761",
  cornmeal: "169697",
  quinoa: "168874",
  spaghetti: "168927",
  noodles: "169755",
  macaroni: "169736",
  peas: "172428",
  chickpeas: "173756",
  beans: "173734",
  almonds: "170158",
  walnuts: "170187",
  peanuts: "173806",
  olive: "171413",
  sunflower: "171025",
  apricot: "173941",
  dates: "168191",
  prune: "168162",
  "iodized-salt": "173468",
  apple: "171688",
  cabbage: "169975",
  carrot: "170393",
};
