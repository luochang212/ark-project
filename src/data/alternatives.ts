export const choices: Record<string, Record<string, string>> = {
  rice: {
    millet: "小米",
    buckwheat: "荞麦米",
    barley: "珍珠大麦",
    cornmeal: "玉米粉",
    quinoa: "藜麦",
    flour: "小麦粉",
  },
  pasta: { spaghetti: "干意大利直面", macaroni: "干通心粉", noodles: "干鸡蛋面" },
  lentils: { peas: "干豌豆", chickpeas: "干鹰嘴豆" },
  nuts: { almonds: "扁桃仁", walnuts: "核桃仁", peanuts: "花生仁" },
  canola: { olive: "橄榄油", sunflower: "葵花籽油" },
  raisins: { apricot: "杏干", dates: "椰枣干", prune: "西梅干" },
};
export const extraCodes: Record<string, string[]> = {
  rice: ["169703", "169716", "170682", "170688", "169699", "168883", "169726"],
  pasta: ["169742", "168906", "168908", "174258"],
  lentils: ["172420", "173727", "174256", "173758"],
  nuts: ["170571", "170583", "170179", "170183", "170185", "170591", "170563", "170557"],
  canola: ["171013", "171028", "171029", "171410", "171411", "171027", "172338"],
  raisins: ["171691", "169121", "169934", "174665", "173945", "168164"],
};
export const portion: Record<string, number> = {
  rice: 500,
  pasta: 500,
  lentils: 500,
  nuts: 250,
  canola: 460,
  raisins: 250,
};
export const hints: Record<string, string> = {
  rice: "按包装要求用安全水充分煮熟。面粉类先调糊或和面再彻底加热，勿生食。",
  pasta: "用安全水按包装说明煮熟，核对小麦、蛋类等过敏原。",
  lentils: "按包装要求浸泡并彻底煮熟，提前核对用水量和燃料。",
  nuts: "选无盐可直接食用的小包装，核对过敏原，防潮避热。",
  canola: "密封避光，开封后及时使用。根据产品标签选择加热方式。",
  raisins: "选无额外加糖的果干，开袋后防潮，随餐食用。",
};
const standard: Record<string, number> = {
  rice: 70,
  millet: 15,
  buckwheat: 15,
  lentils: 75,
  peas: 25,
  nuts: 70,
  walnuts: 30,
  pasta: 70,
  macaroni: 30,
  raisins: 70,
  dates: 30,
};
// Shares are energy weights. Explicit user choices override these tier defaults.
const generous: Record<string, number> = {
  rice: 40,
  millet: 15,
  buckwheat: 15,
  quinoa: 15,
  barley: 15,
  pasta: 40,
  macaroni: 30,
  spaghetti: 30,
  lentils: 50,
  peas: 25,
  chickpeas: 25,
  nuts: 40,
  walnuts: 30,
  almonds: 30,
  canola: 65,
  olive: 35,
  raisins: 40,
  dates: 30,
  apricot: 30,
};
export const presets: Record<string, number>[] = [{}, standard, generous];
