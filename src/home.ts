import { compileSupplies } from "./rules";
import { homeData } from "./data/home";
export const home = compileSupplies(homeData);
export const tasks = [
  [
    "出门前",
    ["carry", "docs", "bag", "map", "signal", "clothes", "power", "adapter", "med-plan", "aid"],
  ],
  ["断炊与饮水", ["crackers", "water", "bottle", "jerrycan", "purification"]],
  [
    "开火与分装",
    [
      "kettle",
      "cook",
      "energy",
      "cutting",
      "storage",
      "pouch",
      "cloth",
      "seasoning",
      "thermal-jar",
    ],
  ],
  [
    "洗漱与换洗",
    [
      "basin",
      "brush",
      "paste",
      "floss",
      "clipper",
      "towel",
      "soap",
      "shampoo",
      "conditioner",
      "lotion",
      "dry",
      "bedding",
      "linen",
      "pillow",
      "sleep-mask",
    ],
  ],
  [
    "断网生活",
    [
      "radio",
      "lamp",
      "battery",
      "books",
      "journal",
      "offline",
      "cards",
      "games",
      "hobby",
      "reading-light",
      "routine",
    ],
  ],
  ["首周鲜食", ["cabbage", "carrot", "apple"]],
] as const;
