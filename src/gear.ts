import type { Item, MedicineId, Plan } from "./model";

type Category = "饮水" | "卫生" | "医疗" | "装备" | "精神";
type Rule = Item["qty"];
const home: Rule = () => 1;
const each: Rule = (p) => p.people;
const personal =
  (count: number): Rule =>
  (p) =>
    p.people * count;
// Packages issued to each person cannot be pooled. Other consumables share a household stock.
const issued =
  (daysPerPack: number): Rule =>
  (p) =>
    p.people * Math.ceil(p.days / daysPerPack);
const shared =
  (personDays: number): Rule =>
  (p) =>
    (p.days * p.people) / personDays;
const only =
  (scene: Plan["scene"], rule: Rule = home): Rule =>
  (p) =>
    p.scene === scene ? rule(p) : 0;
const optional =
  (level: 1 | 2, rule: Rule = home): Rule =>
  (p) =>
    p.level >= level ? rule(p) : 0;
const category =
  (cat: Category) =>
  (
    id: string,
    name: string,
    spec: string,
    unit: string,
    qty: Rule,
    note: string,
    extra = false,
  ): Item => ({ id, name, cat, spec, unit, qty, note, extra });
const water = category("饮水");
const hygiene = category("卫生");
const medical = category("医疗");
const medicine = (id: MedicineId, name: string, spec: string, fallback: Rule, note: string) =>
  medical(id, name, spec, "盒", (p) => p.medicineBoxes?.[id] ?? fallback(p), note);
const gearItem = category("装备");
const leisure = category("精神");
export const bucketLiters = 5;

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

export const personalMedicine = [
  "逐人记录长期用药、过敏史、余量能用到哪天、续方渠道和紧急联系人。无需用药者备健康信息卡。",
  "哮喘患者带本人处方指定的缓解吸入器及行动计划。有严重过敏史者与医生确认是否需随身携带肾上腺素自动注射器。",
  "有低血糖风险者核对血糖仪、试纸、葡萄糖片和已获配的胰高血糖素。使用胰岛素者另核对注射耗材、冷藏要求及断电预案。",
  "按本人处方准备，不共用。核对有效期和存放位置，确保家人了解急救方案。",
];

export const gear: Item[] = [
  water(
    "water",
    "包装饮用水",
    bucketLiters + " L",
    "桶",
    (p) => (p.people * p.days * (p.scene === "heat" ? 6 : 4)) / bucketLiters,
    "全期安全水折算，含饮用、做饭、刷牙，非建议喝水量。CDC 基线约 3.8 L/人日，向上取 4 L，极热暂估 6 L。先备 3 天，尽量到 14 天，其余落实持续安全供水。另计洗涤如厕后，全部生活用水至少按 15 L/人日规划，条件允许按 20 L 或更多。",
  ),
  water(
    "jerrycan",
    "食品级储水桶",
    "10 L • 带盖龙头",
    "只",
    personal(2),
    "每人两只交替取水，原水与净水分开标记。使用前清洗消毒，避光远离化学品，自装安全水每 6 个月换新。",
  ),
  water(
    "bottle",
    "随身水壶",
    "1 L • 防漏",
    "只",
    each,
    "每人单独标记，携行前注满安全水，日常清洗晾干。",
  ),
  water(
    "purification",
    "应急饮用水消毒片",
    "额定处理 50 L",
    "盒",
    (p) => ((p.scene === "heat" ? 6 : 4) * p.people * Math.min(14, p.days)) / 50,
    "两周备用。按批准标签确认适用病原体、浑浊度和接触时间，不能去除所有病原体。疑有化学、燃油或放射性污染时，煮沸和消毒均不可靠，改用安全水源。",
  ),
  water(
    "kettle",
    "带盖煮水壶",
    "3 L",
    "只",
    (p) => p.people / 4,
    "供煮水用，另落实安全热源。微生物风险时按当地煮水公告操作，冷却后加盖防二次污染。",
  ),

  hygiene(
    "brush",
    "软毛牙刷",
    "独立包装",
    "支",
    issued(90),
    "每人约 3 个月一支，刷毛磨损提前换。分开直立晾干，不共用。",
  ),
  hygiene("paste", "含氟牙膏", "120 g", "支", issued(60), "按每人每天两次、共约 2 g 估算。"),
  hygiene(
    "floss",
    "牙线",
    "50 m",
    "盒",
    optional(1, issued(100)),
    "标准及以上按每人每天约半米估算。已有合适的牙缝清洁用品可抵用。",
    true,
  ),
  hygiene(
    "towel",
    "速干毛巾",
    "面巾与浴巾",
    "套",
    (p) => p.people * (p.level === 2 ? 3 : 2),
    "每人两套轮洗，优渥增加一套。分色标记，保持干燥。",
  ),
  hygiene(
    "soap",
    "清洁皂",
    "100 g",
    "块",
    (p) => shared(p.scene === "plague" ? 10 : 20)(p),
    "洗手和洗浴按人日 5 g 估算，疫情翻倍。便后、备餐前优先肥皂和清水洗手。",
  ),
  hygiene(
    "shampoo",
    "洗发水",
    "500 mL",
    "瓶",
    optional(1, shared(100)),
    "按每人每天平均 5 mL 估算，可按习惯调整。",
    true,
  ),
  hygiene("paper", "卫生纸", "150 g", "卷", shared(7), "预估每人每周一卷。防潮密封，分处存放。"),
  hygiene(
    "laundry",
    "洗衣粉",
    "1 kg",
    "袋",
    shared(100),
    "按每人日均 10 g 估算，按包装及实际洗涤频率修正。",
  ),
  hygiene(
    "dish",
    "餐具洗洁精",
    "500 mL",
    "瓶",
    shared(100),
    "按每人每天约 5 mL 估算，餐具用安全水冲净。",
  ),
  hygiene(
    "gloves",
    "清洁手套",
    "长袖橡胶",
    "双",
    issued(90),
    "约每三个月换一双，厨房和厕所清洁用具分开。",
  ),
  hygiene(
    "bags",
    "加厚垃圾袋",
    "30 只 • 45 L",
    "卷",
    (p) => (Math.ceil(p.people / 3) * p.days) / 30,
    "每三人每天一只。垃圾密封，远离水源和食品，按当地要求集中处置。",
  ),
  hygiene(
    "toilet",
    "应急便厕套件",
    "带盖桶及 30 次内袋",
    "套",
    each,
    "断水短期备用。长期必须落实可用厕所、补充内袋及安全清运，避免污染水源。",
  ),
  hygiene(
    "personal-care",
    "个人护理用品",
    "按需配齐全期",
    "套",
    each,
    "逐人核对经期用品、失禁用品、剃须等个人需求，标准档起另列指甲剪。按每月实际消耗乘计划月数，不适用部分可略过。",
  ),
  hygiene(
    "rub",
    "免洗手消毒液",
    "酒精 ≥ 60% • 250 mL",
    "瓶",
    (p) => shared(p.scene === "plague" ? 25 : 90)(p),
    "缺水时备用，疫情按每人日均 10 mL，平时约每季一瓶。手有明显污垢优先水洗，远离火源。",
  ),
  hygiene(
    "surface",
    "表面消毒剂",
    "即用型 • 500 mL",
    "瓶",
    (p) => p.days / (p.scene === "plague" ? 14 : 60),
    "每户备量估算，疫情每两周一瓶。先清洁，再按产品标签使用，注意通风，严禁与其他清洁剂混用。",
  ),
  hygiene(
    "isolation",
    "独立洗漱与餐具包",
    "分色标记",
    "套",
    only("plague", each),
    "从已有洗漱用品和餐具中分出个人专用套装，做好标记，只补缺件。按当地卫生部门针对具体疾病的措施安排照护。",
  ),

  medical(
    "med-plan",
    "个人用药与续方包",
    "急救药、长期处方与耗材",
    "套",
    each,
    personalMedicine.join(""),
  ),
  medical(
    "aid",
    "家庭急救包",
    "含纸质急救手册",
    "套",
    (p) => p.people / 4,
    "每四人一套。把能覆盖较大伤口的无菌敷料、绷带和检查手套放在最易取处，再核对创可贴、胶带、急救剪及镊子。手套和补充敷料从已有库存分装。提前参加正规急救培训。",
  ),
  medical(
    "dressings",
    "伤口护理与敷料",
    "无菌纱布 20 片及胶带",
    "包",
    issued(180),
    "每人半年一包，受潮、破损或过期即换。小擦伤用清洁流动水冲洗后覆盖无菌敷料，无需常规涂抗生素。皮肤红肿或“发炎”要先辨明原因。莫匹罗星软膏（百多邦软膏）是外用抗生素，仅在医药人员确认适用时用于脓疱病等局部细菌感染。红肿扩散、流脓或伴发热尽快就医，严重外伤立即呼救。",
  ),
  medical(
    "exam-gloves",
    "一次性检查手套",
    "无粉丁腈 • 20 双",
    "盒",
    (p) => shared(p.scene === "plague" ? 40 : 180)(p),
    "按照护接触频率修正。每次使用后丢弃并清洁双手。",
  ),
  medical(
    "temp",
    "电子体温计",
    "含备用电池",
    "支",
    (p) => (p.scene === "plague" ? p.people : Math.ceil(p.people / 4)),
    "平时每四人一支，疫情每人一支。按说明清洁，不混用测量部位。",
  ),
  medicine(
    "ors",
    "口服补液盐",
    "低渗型（Ⅲ）• 6 袋",
    each,
    "急性腹泻先补液。考虑同餐或同水源可能多人发病，默认每人一盒起备。按每袋说明用规定量安全水冲配，实际需要随丢失量变化。蒙脱石散不能代替补液。便血、严重脱水或无法饮水立即就医。",
  ),
  medicine(
    "fever-pain",
    "退热止痛药",
    "对乙酰氨基酚片（单方）",
    home,
    "成人感冒发烧（发热）不适、常见紧张型头痛或肌肉痛，全家先核对一盒小包装。肝病或长期大量饮酒者先咨询医生。布洛芬片是备选，有胃溃疡史、肾病、脱水或妊娠时勿自行用。不自行叠加或交替用药。散利痛（复方对乙酰氨基酚片Ⅱ）和部分复方感冒药也含对乙酰氨基酚，避免重复。突发剧烈头痛立即急诊。",
  ),
  medicine(
    "antihistamine",
    "抗过敏药",
    "氯雷他定或西替利嗪",
    () => 0,
    "有过敏性鼻炎或荨麻疹史者按需选备。成人过敏性喷嚏、流清涕或风团瘙痒，可选氯雷他定片或盐酸西替利嗪片，不自行合用。服后困倦勿驾车。突发舌喉肿胀或呼吸困难立即呼叫急救，勿等待口服药起效。",
  ),
  medical(
    "mask",
    "颗粒物防护口罩",
    "合规 KN95 或 N95 • 10 只",
    "盒",
    (p) => (p.scene === "plague" ? shared(10) : issued(180))(p),
    "呼吸道疫情按每人每日一只估算，其他情形每半年一盒。选贴合脸型的型号，受潮、损坏或脏污及时更换，按实际接触次数增备。",
  ),

  gearItem(
    "docs",
    "防水证件袋",
    "证件副本与应急现金",
    "套",
    each,
    "装入身份及医疗资料、紧急联系人、小额现金和备用钥匙，贴身保管。",
  ),
  gearItem(
    "bag",
    "应急背包",
    "按个人负重试背",
    "只",
    each,
    "单独打包三天即食食品、安全水与补水方案、常用药、证件、照明、换洗衣物，置于易取处。",
  ),
  gearItem(
    "map",
    "纸质地图与联络卡",
    "本地及目的地",
    "套",
    each,
    "写明家人电话、集合点、附近医疗机构、官方应急广播频率。提前约定失联后的报平安时间。",
  ),
  gearItem(
    "radio",
    "便携收音机",
    "电池供电 • AM/FM",
    "台",
    home,
    "出发前试收当地应急广播，抄下频率，备好匹配电池。",
  ),
  gearItem("lamp", "头灯", "低功耗 • 可换电池", "只", each, "夜间行动及停电照明，出发前实测续航。"),
  gearItem(
    "battery",
    "备用电池",
    "按设备配齐一轮",
    "组",
    (p) => Math.ceil(p.days / 30) * (p.level === 2 ? 2 : 1),
    "按每月一轮、优渥两轮估算。逐台核实头灯、收音机等型号和实际耗电，长期断电另备充电电池及供电。",
  ),
  gearItem(
    "power",
    "充电宝与线材",
    "合规产品 • 20,000 mAh",
    "套",
    each,
    "满电出发，避免暴晒和高温车内存放。仅供短时通讯，另落实持续充电渠道。",
  ),
  gearItem(
    "solar",
    "便携太阳能充电板",
    "带稳压 USB 输出",
    "块",
    optional(1, (p) => p.people / 3),
    "为手机、充电宝补能，实测光照与接口。阴雨天和室内输出有限。",
    true,
  ),
  gearItem(
    "cook",
    "带盖锅与餐具",
    "锅、4 人份餐具、手动开罐器",
    "套",
    (p) => p.people / 4,
    "每组最多四人共用一锅和一把手动开罐器，碗筷按实际人数每人一份。确认与现有炉具匹配。",
  ),
  gearItem(
    "energy",
    "烹饪能源储备",
    "每户一周用量",
    "份",
    (p) => p.days / 7,
    "先按全家实际菜谱试做并计量，再核算周用量。遵守储运限量，分期补给。停电停气另备免煮食物，绝不在室内使用露营炉或炭火。",
  ),
  gearItem(
    "storage",
    "防潮储粮容器",
    "食品级密封 • 20 L",
    "只",
    shared(30),
    "按每人每月一只粗估，依干粮体积增减。保留原包装标签，离地避潮，先到期先食用。",
  ),
  gearItem(
    "fire",
    "居家消防用品",
    "烟感、一氧化碳报警器及灭火器",
    "套",
    home,
    "每户核对配置，按房屋层数、卧室分布及当地规范增配。依说明检查有效期、电池与安装位置。",
  ),
  gearItem(
    "tools",
    "家庭修补包",
    "胶带、绳、针线、防水布",
    "套",
    home,
    "修补衣物和简单遮雨。结构、电气和燃气故障交专业人员处理。",
  ),
  gearItem(
    "clothes",
    "换洗衣物与雨具",
    "内衣袜、外套、雨具、鞋",
    "套",
    each,
    "每套含至少三组贴身换洗衣袜，选合脚防滑鞋及适季外衣。防雨可用已有雨衣、雨披或雨伞，不重复采购。",
  ),
  gearItem(
    "bedding",
    "寝具与隔潮垫",
    "按当地夜间温度选型",
    "套",
    each,
    "核对乡下现有被褥，保持干燥，做好隔地防潮。",
  ),
  gearItem(
    "thermometer",
    "室内温湿度计",
    "电池式",
    "只",
    home,
    "放在主要生活区，避开直晒及热源，关注夜间最低温和午后高温。",
  ),
  gearItem(
    "layers",
    "分层防寒服",
    "排汗内层、保温层、防风外层",
    "套",
    only("cold", each),
    "每人另备干燥内层，衣服受潮及时换，避免大量出汗后失温。",
  ),
  gearItem(
    "mittens",
    "保暖帽与手套",
    "含厚袜",
    "套",
    only("cold", personal(2)),
    "每人两套轮换，保证手脚及头部干燥温暖。",
  ),
  gearItem(
    "sleeping",
    "低温睡袋",
    "按舒适温标选购",
    "条",
    only("cold", each),
    "以预计最低室温为依据，搭配隔热垫。睡袋无法替代安全供暖。",
  ),
  gearItem(
    "insulation",
    "门窗保温材料",
    "厚帘与密封条",
    "套",
    only("cold"),
    "测量主要房间后采购，严禁堵塞必要通风口、排烟及逃生通道。",
  ),
  gearItem(
    "heating",
    "供暖与能源保障",
    "每户全期方案",
    "套",
    only("cold"),
    "确认合规供暖设备、维护状态、实测能耗及持续供应。断供时提前转移至有供暖场所。",
  ),
  gearItem(
    "shade",
    "遮阳帘与遮阳网",
    "按向阳窗面积",
    "套",
    only("heat"),
    "白天遮挡直射阳光，室外更凉且空气安全时通风。",
  ),
  gearItem(
    "sunwear",
    "宽檐帽与透气衣物",
    "浅色宽松",
    "套",
    only("heat", personal(2)),
    "每人两套轮换，避开最热时段外出。",
  ),
  gearItem(
    "cooling",
    "降温与备用供电方案",
    "空调或可达避暑点",
    "套",
    only("heat"),
    "核对制冷能力和供电，提前确认可去的凉爽地点。室温超过约 32°C 时风扇可能增加热负担。",
  ),
  gearItem(
    "screen",
    "蚊帐",
    "按床位配备",
    "顶",
    only("heat", each),
    "按每人独立床位估算，检查破洞，配合纱窗和清理积水。",
  ),
  gearItem(
    "airfilter",
    "空气净化器与滤芯",
    "HEPA • 依房间选型",
    "套",
    only("plague", optional(1)),
    "呼吸道疫情可辅助改善室内空气，按空间与运行时间配滤芯，仍需安全通风和其他防护。",
    true,
  ),
  gearItem(
    "evac",
    "随身保温毯与防雨袋",
    "轻量折叠",
    "套",
    only("war", each),
    "用于临时安置或转移途中的防风防雨，不能替代长期寝具。",
  ),
  gearItem(
    "signal",
    "求救哨",
    "带挂绳",
    "只",
    each,
    "每人核对应急背包是否自带可用哨子，已有无需另购。固定在易取位置，受困且环境安全时用于呼救。",
  ),

  leisure(
    "books",
    "纸质书籍",
    "小说、散文、实用读物",
    "本",
    optional(1, (p) => Math.ceil(p.days / (p.level === 2 ? 15 : 30)) * Math.ceil(p.people / 2)),
    "每两人共享，标准档每月一本，优渥档每半月一本。可用已有读物。",
    true,
  ),
  leisure(
    "journal",
    "笔记本与铅笔",
    "100 页及削笔器",
    "套",
    (p) => (p.level ? issued(100)(p) : Math.ceil(p.days / 100)),
    "基础档全家共用一本，其余档每人一本，每百天补一本。每天一页记录物资、身体状况、联系时间与心情，减少对电子设备依赖。",
  ),
  leisure(
    "routine",
    "作息表与心理支持卡",
    "纸质 • 可自行制作",
    "份",
    optional(1, each),
    "列出固定睡眠、进餐、活动、与亲友联系的时段，抄下可信联系人和当地心理援助电话。压力持续影响生活时尽早寻求专业帮助。",
    true,
  ),
  leisure(
    "cards",
    "扑克牌或旅行棋",
    "无电娱乐",
    "副",
    optional(1, (p) => p.people / 4),
    "可单人接龙或共同游戏，每天安排固定休息时间。",
    true,
  ),
  leisure(
    "hobby",
    "个人兴趣包",
    "画具、手工或乐谱",
    "套",
    optional(2, each),
    "按个人兴趣搭配六个月耗材，优先选择无电、低噪音活动。",
    true,
  ),
];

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
