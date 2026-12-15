<div align="center">
  <a href="https://www.luochang.ink/ark-project/"><img src="./img/ark-banner.webp" width="100%" alt="方舟计划" /></a>
  <h1>Ark Project</h1>
</div>

<p align="center">
  <a href="https://github.com/luochang212/ark-project/stargazers"><img src="https://img.shields.io/github/stars/luochang212/ark-project?style=flat-square&amp;logo=github&amp;color=f5da00" alt="GitHub Stars" /></a>
  <a href="https://github.com/luochang212/ark-project/forks"><img src="https://img.shields.io/github/forks/luochang212/ark-project?style=flat-square&amp;logo=github&amp;color=f5da00" alt="GitHub Forks" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-ISC-f5da00?style=flat-square" alt="代码采用 ISC 许可" /></a>
  <a href="https://github.com/luochang212/ark-project/actions/workflows/ci.yml"><img src="https://github.com/luochang212/ark-project/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI" /></a>
</p>

方舟计划是一款可以离线使用的家庭应急物资规划工具。输入人数和天数，就能生成采购清单和每日餐单。填入家里已有的库存，还能算出每样物资缺多少、哪天开始缺粮。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./img/inventory-dark.png" />
  <img src="./img/inventory-light.png" width="100%" alt="方舟计划采购清单，展示情境、人数、天数、生活标准和各物资的需求、已有与待购数量" />
</picture>

<p align="center">
  <strong><a href="https://www.luochang.ink/ark-project/">打开应用 ↗</a></strong> ·
  <a href="./docs/usage.md">使用说明</a> ·
  <a href="./plans-180.csv">需求矩阵</a> ·
  <a href="https://www.luochang.ink/ark-project/adr/">决策档案</a> ·
  <a href="https://github.com/luochang212/ark-project/issues">反馈问题</a>
</p>

## 🚀 快速开始

[在线使用](https://www.luochang.ink/ark-project/)，无需注册。默认方案为 1 名成人、180 天、极寒、标准档。

1. 在「采购清单」调整情境、人数、天数和生活标准，点击物资名称填写已有数量。
2. 在「营养分析」替换食材或调整配比，采购量和每天的三餐会随之更新。
3. 在「每日餐单」选择「按已有推演」，查看首次缺料日期。推演不会扣减库存。

只想查用量，可以直接下载 [180 天物资清单（CSV）](./plans-180.csv)，对比极寒、极热、瘟疫、战争和综合方案在基础、标准、优渥三档下的需求。

## 📦 离线使用

首次联网加载完成后即可断网使用。也可以在本地运行 `bun run build`，将生成的 `dist/index.html` 复制到其他设备，用 Chrome 直接打开。

计划和库存保存在浏览器中。网页版和独立文件不自动同步，换设备前请在「居家盘点 → 数据与设备」下载 JSON 备份。[备份与恢复](./docs/usage.md#离线使用与备份)

## 🧰 技术栈

| 模块 | 技术选型 |
| --- | --- |
| 前端 | React 19、TypeScript 7 |
| 组件与样式 | Endfield UI、Tailwind CSS 4、Lucide React |
| 本地存储与离线缓存 | localStorage 保存方案和库存，Service Worker 缓存网页资源 |
| 构建 | Vite 8、vite-plugin-singlefile（生成独立 HTML） |
| 代码检查与测试 | Oxfmt、Oxlint、Playwright |
| 持续集成与部署 | GitHub Actions、GitHub Pages |

## 本地开发

开发环境为 Bun 1.3.14 和 Node.js 24，浏览器测试使用本机 Chrome。

```sh
git clone https://github.com/luochang212/ark-project.git
cd ark-project
bun install --frozen-lockfile
bun run dev
```

| 命令 | 用途 |
| --- | --- |
| `bun run check` | 检查格式、静态规则、类型、架构决策和计算结果 |
| `bun run matrix` | 生成 1 名成人、180 天的 [15 组需求数据](./plans-180.csv) |
| `bun run build` | 构建单文件 HTML 和离线网页 |
| `bun run smoke` | 构建后验证布局、离线重载和备份恢复 |

推送到 `main` 后，[GitHub Actions](https://github.com/luochang212/ark-project/actions/workflows/ci.yml) 检查通过后部署到 GitHub Pages。

<details>
<summary>架构决策与数值校验</summary>

### 架构决策

[浏览决策档案](https://www.luochang.ink/ark-project/adr/)，了解离线使用、布局稳定和餐单设计的取舍。仓库已初始化 [ADR Kit](https://github.com/luochang212/adr-kit)。安装依赖后可直接查询，首次使用代理工作流时运行 `bun run adr:setup` 生成本地技能。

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

</details>

## 🤝 如何贡献

- [报告问题或提出建议](https://github.com/luochang212/ark-project/issues)。计算问题请附情境、人数、天数、生活标准和预期结果，避免公开个人库存备份。
- 修订物资或食品数据时，请附来源、计量单位和换算依据。运行 `bun run matrix` 更新静态矩阵。
- 提交代码前运行 `bun run fmt` 和 `bun run check`。涉及界面或离线功能时再运行 `bun run build && bun run smoke`。详见 [AGENTS.md](./AGENTS.md) 和 [架构决策记录](./adr/README.md)。

## 🙏 数据来源与致谢

- 物资分类参考 [2022 年上海居家物资清单](https://www.luochang.ink/posts/inventory_list/)。
- [食物成分表](./src/nutri-data.json) 摘自 [USDA FoodData Central](https://fdc.nal.usda.gov/download-datasets/) SR Legacy，保留 FDC 编号和缺失值。部分配给按示例包装估算，矿物质和维 C 参考同类食物，混合蔬菜以冻干红甜椒近似。未计烹调损耗、调味和补充品。
- 界面使用 [Endfield UI](https://github.com/icaruszezen/endfield-ui) 的组件、设计令牌和纹理（MIT）。

## 开源许可与品牌声明

- **代码**采用 [ISC 许可证](./LICENSE)，允许商业使用、修改和分发。复制软件时请保留版权与许可声明。
- **品牌和视觉素材**按[品牌与素材使用指南](./BRAND.md)授权。欢迎分享原版、内部部署和引用截图。公开发布独立衍生产品时，请使用自己的名称与标识。
- **原创说明文字与生存指南正文**采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.zh-hans)。署名示例为「《方舟计划》，Chang Luo，2026，[项目来源](https://github.com/luochang212/ark-project)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)」。如有修改，请注明改动。

完整范围与第三方材料说明见 [NOTICE](./NOTICE)。在网页和离线应用中，打开「居家盘点 → 数据与设备 → 许可与品牌声明」即可查阅。
