import type { Plan } from "./model";
import { compileSupplies } from "./rules";
import { gearData } from "./data/gear";
export { personalMedicine } from "./data/gear";
export const gear = compileSupplies(gearData);
export const bucketLiters = gearData.find((i) => i.id === "water")!.rules[0].period!;
export const emergencySteps = [
  [
    "立即呼救",
    "突发胸痛或胸口压榨感、口角歪斜或一侧无力、说话不清、严重呼吸困难、意识异常或大出血，立即拨打当地急救电话（中国大陆 120）。说清位置、症状和发作时间，听从调度员指引。",
  ],
  [
    "严重过敏",
    "疑似严重过敏反应，如突发舌喉肿胀、呼吸困难，若本人已获配肾上腺素自动注射器，立即按急救方案使用并呼救。不要等待口服抗过敏药起效。",
  ],
  [
    "严重低血糖",
    "意识不清或不能安全吞咽时立即呼救，禁止喂糖、喂水或喂药。若已配胰高血糖素且照护者受过培训，按个人方案使用。",
  ],
  ["严重外出血", "呼救同时用纱布或干净布持续直接压迫出血处。如有嵌入物，不拔出，压迫其周围。"],
] as const;

export const gearNotes: Record<Plan["scene"], string[]> = {
  cold: [
    "先确认老家有持续供暖、安全通风和防冻水源。供暖无保障时提前转移，不能仅靠增加食量。",
    "发电机、炭火及露营炉不得在屋内或车库运行。发现意识模糊、言语含糊等疑似失温表现，立即呼救并转移至温暖干燥处。",
  ],
  heat: [
    "避开午后高温搬运。落实遮阳、持续安全供水和空调避暑点，照顾独居老人和慢病患者。限水者请先问医生。",
    "高温下意识混乱或昏倒应立即呼叫急救，移到凉处并用凉湿布等迅速降温，不要喂水。",
  ],
  plague: [
    "按呼吸道疫情估算。优先遵守当地针对病种的公共卫生指引，减少接触，安全通风，佩戴贴合的口罩，安排分室照护。",
    "肠道传播时更需安全饮水、食品卫生和如厕后洗手。提前确认远程问诊与药品补给渠道，呼吸困难立即急救。",
  ],
  war: [
    "遵循当地应急部门的避难与撤离指令。先核实道路、目的地和官方安置点，条件不安全时不要为采购冒险出行。",
    "将三天即食食品、安全水与补水方案、药物、证件及联络卡单独打包。提前与家人约定集合方式，确保老人和行动不便者有人协助。",
  ],
};

export const gearSources: [string, string][] = [
  [
    "北京市政府 · 何时拨打 120",
    "https://www.beijing.gov.cn/fuwu/bmfw/sy/jrts/202607/t20260713_4759730.html",
  ],
  [
    "美国红十字会 · 严重外出血",
    "https://www.redcross.org/take-a-class/resources/learn-first-aid/bleeding-life-threatening-external",
  ],
  ["英国 NHS · 哮喘行动计划", "https://www.nhs.uk/conditions/asthma/"],
  ["英国 NHS · 低血糖急救", "https://www.nhs.uk/conditions/low-blood-sugar-hypoglycaemia/"],
  [
    "CDC · 低血糖与胰高血糖素",
    "https://www.cdc.gov/diabetes/treatment/treatment-low-blood-sugar-hypoglycemia.html",
  ],
  ["CDC · 应急处方准备", "https://www.cdc.gov/prepare-your-health/take-action/prescriptions.html"],
  ["中国原发性头痛入户调查", "https://pubmed.ncbi.nlm.nih.gov/22590713/"],
  ["中国社区急性胃肠炎调查", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10165855/"],
  ["中国成人过敏性鼻炎调查", "https://pubmed.ncbi.nlm.nih.gov/37008533/"],
  ["中国成人高血压调查", "https://pubmed.ncbi.nlm.nih.gov/36631148/"],
  ["吉林体检人群感冒调查", "https://pubmed.ncbi.nlm.nih.gov/29486739/"],
  ["CDC · 普通感冒处理", "https://www.cdc.gov/common-cold/treatment/"],
  ["NICE · 头痛处理", "https://www.nice.org.uk/guidance/cg150/chapter/Recommendations"],
  ["英国 NHS · 成人布洛芬", "https://www.nhs.uk/medicines/ibuprofen-for-adults/"],
  ["IDSA · 感染性腹泻与补液", "https://www.idsociety.org/practice-guideline/infectious-diarrhea"],
  [
    "WHO · 压力与日常心理支持",
    "https://www.who.int/en/news-room/questions-and-answers/item/stress",
  ],
  [
    "CDC · 家庭应急储水",
    "https://www.cdc.gov/water-emergency/about/how-to-create-and-store-an-emergency-water-supply.html",
  ],
  [
    "WHO · 应急生活用水与卫生",
    "https://www.who.int/teams/environment-climate-change-and-health/water-sanitation-and-health/environmental-health-in-emergencies/humanitarian-emergencies",
  ],
  ["CDC · 应急饮水安全与处理局限", "https://www.cdc.gov/water-emergency/about/"],
  [
    "美国红十字会 · 家庭与撤离应急包",
    "https://www.redcross.org/get-help/how-to-prepare-for-emergencies/survival-kit-supplies.html",
  ],
  [
    "ADA · 牙刷更换与口腔护理",
    "https://www.ada.org/resources/ada-library/oral-health-topics/toothbrushes/",
  ],
  [
    "吉林省药监局 · 家庭常备药",
    "https://mpa.jl.gov.cn/gzfw/kpzs/ypaqzs/twzs2/202407/t20240702_8928587.html",
  ],
  [
    "北京市政府 · 退热药与复方感冒药",
    "https://www.beijing.gov.cn/fuwu/bmfw/sy/jrts/202611/t20261101_4926963.html",
  ],
  ["中国医药信息查询平台 · 散利痛", "https://www.dayi.org.cn/drug/1157779"],
  ["中国医药信息查询平台 · 百多邦软膏", "https://m.dayi.org.cn/qa/333759.html"],
  [
    "美国皮肤科学会 · 小伤口护理",
    "https://www.aad.org/public/everyday-care/injured-skin/burns/treat-minor-cuts",
  ],
  [
    "英国 NHS · 氯雷他定",
    "https://www.nhs.uk/medicines/loratadine/common-questions-about-loratadine/",
  ],
  ["英国 NHS · 严重过敏反应", "https://www.nhs.uk/conditions/anaphylaxis/"],
  [
    "湛江市市场监管局 · 腹泻用药",
    "https://zjamr.zhanjiang.gov.cn/zwdt/xwfbt/content/post_1839093.html",
  ],
  ["WHO · 腹泻与补液", "https://www.who.int/en/news-room/fact-sheets/detail/diarrhoeal-disease"],
  [
    "CDC · 冬季风暴与取暖安全",
    "https://www.cdc.gov/winter-weather/safety/stay-safe-during-after-a-winter-storm-safety.html",
  ],
  ["CDC · 高温健康防护", "https://www.cdc.gov/heat-health/about/index.html"],
  ["CDC · 中暑急救", "https://www.cdc.gov/extreme-heat/media/pdf/Heat_Related_Illness.pdf"],
  [
    "CDC · 呼吸道感染防护",
    "https://www.cdc.gov/respiratory-viruses/prevention/precautions-when-sick.html",
  ],
  ["CDC · 手部卫生与清洁", "https://www.cdc.gov/respiratory-viruses/prevention/hygiene.html"],
];
