<div align="center">
  <img src="./public/icon-192.png" width="76" alt="" />
  <h1>方舟计划</h1>
  <p>家庭应急物资规划工具 · 从 180 天的采购清单，到每一天的三餐</p>
  <a href="https://github.com/luochang212/ark-project/stargazers"><img src="https://img.shields.io/github/stars/luochang212/ark-project?style=flat&logo=github" alt="GitHub Stars" /></a>
  <a href="https://github.com/luochang212/ark-project/forks"><img src="https://img.shields.io/github/forks/luochang212/ark-project?style=flat&logo=github" alt="GitHub Forks" /></a>
  <a href="https://github.com/luochang212/ark-project/actions/workflows/ci.yml"><img src="https://github.com/luochang212/ark-project/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI" /></a>
  <a href="https://www.luochang.ink/ark-project/"><img src="https://img.shields.io/badge/PWA-Offline%20Ready-f5da00?style=flat&logo=pwa" alt="支持离线使用" /></a>
  <p><strong><a href="https://www.luochang.ink/ark-project/">打开应用</a></strong>　·　<a href="https://www.luochang.ink/ark-project/adr/">决策档案</a>　·　<a href="./plans-180.csv">180 天需求矩阵</a>　·　<a href="#三离线使用与备份">离线使用</a>　·　<a href="https://github.com/luochang212/ark-project/issues">反馈问题</a></p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./img/inventory-dark.png" />
    <img src="./img/inventory-light.png" width="100%" alt="方舟计划采购清单，展示情境、人数、天数、生活标准和各物资的需求、已有与待购数量" />
  </picture>
</div>

## 一、从家里已有的物资开始

假设家里还有两袋 5 kg 的大米。选好人数和天数，在「采购清单」搜索大米，点开物资，填入已有库存 **2 袋**。如果方案需要 6 袋，待购就是 **4 袋**。换成极热或综合方案，库存仍是 2 袋，应用会重新计算缺口。

| 想解决的问题 | 打开页面 | 可以做什么 |
| --- | --- | --- |
| 家里已经有什么？ | 居家盘点 | 按出门、开火、换洗和断网生活核对物资，按需加入首周鲜食 |
| 还要买多少？ | 采购清单 | 选择情境、人数、天数和生活标准，对照五种方案的三档用量 |
| 不吃某种食物怎么办？ | 营养分析 | 查看营养素，排除、锁定或按热量份数替换食品 |
| 哪一天会吃完？ | 每日餐单 | 按天查看搭配，从已有库存或全部备齐两种起点推演消耗 |
| 出发前还缺什么条件？ | 生存指南 | 核对首车物资、分阶段用水、运输和储备条件 |

设计参考了 [2022 年上海居家物资清单](https://www.luochang.ink/posts/inventory_list/)。实际出行前请核对当地官方指令、路线、住处和水电条件。无法安全出行时暂停采购。

## 二、清单如何计算

**选情境。** 极寒、极热、瘟疫、战争可以单独规划。综合方案按四种情境择一发生准备，共用一套常规口粮，默认每人每天 2,500 千卡。用水、断炊口粮和其他物资逐项取最高需求。各情境分别记住热量目标，共享库存与食物替换偏好。

**选生活标准。** 三档共用热量目标、饮水和断炊储备规则。下表按默认极寒、1 人、180 天、不含首周鲜食举例。

| 档次 | 采购清单 | 常规餐单食材 | 主要差别 |
| --- | ---: | ---: | --- |
| 基础 | 66 项 | 11 种 | 每组默认一种，精简换洗、分装和娱乐用品，优先利用家中现有物资 |
| 标准 | 87 项 | 18 种 | 轮换杂粮、豆类和坚果，增加牙线、洗发水、替换床品与读物 |
| 优渥 | 103 项 | 26 种 | 增加藜麦、鹰嘴豆、扁桃仁、橄榄油等轮换选择，配备睡枕、眼罩、阅读灯和桌游等 |

手动配比与排除项优先于各档默认值。只排除食材时，其余食材仍跟随档次变化。要清除整组手动份数和排除项，请点击「恢复本组」。换档后请检查新增食材的过敏原。基础档仅精简默认采购项目，个人日常护理仍按需准备。

**核对药箱。** 在「生存指南 → 成人家庭药箱」点药名，按实际包装、病史和补给间隔调整全家目标盒数。抗过敏药默认按需添加。查看[疾病调查、180 天风险估算与选药依据](./docs/medicine.md)。

**换食物。** 在「营养分析 → 替换与配比」中，同组食品的份数设为 3 和 1，分别获得该组 75% 和 25% 的热量。锁定可阻止自动更换。自动优化比较单品与等热量双品组合，价格、体积与用电量使用示例参数，应用前请核对超限提示。排除单品仍需检查其他食品的过敏原。

**看消耗。** 每餐列出食材组合和用量，做法由你决定。替换食材后，餐单、营养和采购量随之更新。餐单默认展示每人用量，消耗明细按全家计算。食材按实际克数累计，采购按整包装向上取整。浏览餐单不会扣减库存，修改方案会重新推演整个周期。在页面间往返会保留本次选择的每人或全家用量、期初库存模式。即食压缩饼干列在「食品储备 → 应急口粮」，按每包 450 千卡单独折算。战争与综合预留 7 天，其余预留 3 天，均不超过计划天数。「居家盘点 → 断炊与饮水」可登记库存，首车所带的部分从中分出。

**核库存。** 勾选表示备齐，撤销本次勾选可恢复原数量。手动登记或重载后的库存请在物资详情中修改。分类计数跟随关键词和采购状态变化。清单右上角「⋯」可导出或打印完整方案，忽略当前筛选。

## 三、离线使用与备份

| 使用方式 | 操作 |
| --- | --- |
| 网页与安装版 | 首次联网[打开应用](https://www.luochang.ink/ark-project/)，出发前断网刷新一次，确认清单可用。支持安装的浏览器可将应用添加到设备。 |
| 独立 HTML | 按下方步骤构建，将 `dist/index.html` 单独复制到目标设备，用 Chrome 打开。界面、物资规则和食物成分已内置，外部参考链接需联网。 |
| 备份与迁移 | 在「居家盘点」下载 JSON 备份，在目标设备恢复。网页与独立文件各自保存数据。清理浏览器、移动文件或使用隐私模式可能丢失库存。 |
| 静态查阅 | [需求矩阵](./plans-180.csv) 按 1 名成人、180 天生成，覆盖 5 种方案 × 3 档生活标准。0 表示该方案未启用该物资，包括未开启的首周鲜食和未选用的替换候选。CSV 仅供查阅，恢复方案请使用 JSON。 |

同一浏览器中请尽量只用一个页面盘点。若提示「其他页面已更新，暂停保存」，请在「居家盘点」下载本页备份，再刷新读取最新存档。两份数据不会自动合并。恢复备份会整体替换方案和库存。

若提示「存档异常，暂停保存」，请到「居家盘点 → 数据与设备」先下载异常原存档（如可读取），修复后可直接导入；也可恢复此前备份的有效 JSON。此时普通的「下载备份」只包含当前显示的方案。若提示「无法访问本地存储，未保存」，说明浏览器禁止访问本地存储，本次修改不会保存，请下载备份或改用允许存储的浏览器。

## 四、本地开发

准备 Bun 1.3.14 和 Node.js 24。浏览器测试使用本机 Chrome。

```sh
git clone https://github.com/luochang212/ark-project.git
cd ark-project
bun install --frozen-lockfile
bun run dev
```

生成独立文件并预览生产版本，在项目根目录执行

```sh
bun run build
bun run preview --host 127.0.0.1
```

应用使用 React、TypeScript、Vite 和 Tailwind CSS。开发与预览服务只提供前端资源，计划和库存保存在浏览器中。推送到 `main` 后，[GitHub Actions](https://github.com/luochang212/ark-project/actions/workflows/ci.yml) 检查通过后部署到 GitHub Pages。

### 架构决策

仓库已初始化 [ADR Kit](https://github.com/luochang212/adr-kit)。安装依赖后可直接查询，首次使用代理工作流时运行 `bun run adr:setup` 生成本地技能。

```sh
bun run adrkit list
bun run adrkit relevant src/useWeb.ts
bun run adrkit show 1
bun run adr:validate
```

`bun run check` 和 CI 均包含决策记录校验。可运行 `bun run hooks:install` 在本地提交前自动检查。

### 数值校验

[回归验证说明](./docs/regressions.md) 记录了跨页保存、配比继承和餐单边界的复现步骤。运行 `bun run test` 可单独复核计算。[餐单测试](./scripts/verify.mjs) 检查逐餐分配、全期消耗、存档校验和综合方案的断炊储备。[边界与守恒检查](./scripts/invariants.mjs) 从独立的整数规格检验包装是否够用、少一包是否不足，并逐餐反算营养与库存。供能比例按三大营养素每克 4、9、4 千卡折算后归一化，[通用折算值和食物特定能量值可能有差异](https://fdc.nal.usda.gov/Foundation_Foods_Documentation/)。

用水等九项规则遍历五种方案、1–50 人、1–730 天。断炊口粮另测 1,800–3,500 千卡和 1–8 天，覆盖 3 天及 7 天上限两侧。食材替换采用组合样例。校验范围限于软件规则，不代表长期营养、实际保质期或所有家庭的需求均已验证。

## 五、如何贡献

- [报告问题或提出建议](https://github.com/luochang212/ark-project/issues)。计算问题请附情境、人数、天数、生活标准和预期结果，避免公开个人库存备份。
- 修订物资或食品数据时，请附来源、计量单位和换算依据。运行 `bun run matrix` 更新静态矩阵。
- 提交代码前运行 `bun run fmt` 和 `bun run check`。涉及界面或离线功能时再运行 `bun run build && bun run smoke`。详见 [AGENTS.md](./AGENTS.md) 和 [架构决策记录](./adr/README.md)。

## 六、数据来源与致谢

[USDA FoodData Central](https://fdc.nal.usda.gov/download-datasets/) 的 SR Legacy 数据摘录存于 [成分数据表](./src/nutri-data.json)，保留 FDC 编号和缺失值。食物成分库和常温配给候选范围不同。原有配给按示例包装估算，新增候选采用成分表。矿物质与维 C 采用同类食物作参考，混合蔬菜以冻干红甜椒作近似，未计烹调损耗、调味和补充品，实际须按商品复核。

营养数值用于规划，特殊饮食、处方药与供暖负荷需要另行核实。

导航栏可切换纸白与烟黑主题。界面使用 [Endfield UI](https://github.com/icaruszezen/endfield-ui) 的 React 组件、设计令牌和纹理，采用 Tailwind CSS 4 的 Vite 插件按需生成样式。项目未使用 Game 入口和游戏素材。Endfield UI 为非官方项目，组件采用 MIT 许可。本仓库代码采用 ISC 许可，见 [LICENSE](./LICENSE)；两者署名及许可均随离线 HTML 分发。
