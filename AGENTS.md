# 方舟计划 · 仓库协作指南

本指南适用于整个仓库。界面、用户文档和变更说明使用简体中文，代码标识符沿用英文。开始前查看 `git status -sb`，保留工作区已有修改。

## 先确认改动落在哪一层

| 任务 | 主要入口 |
| --- | --- |
| 情境、档次、需求、库存缺口 | `src/model.ts`、`src/planner.ts`、`src/PlanControls.tsx` |
| 食品、装备、居家物资 | `src/food.ts`、`src/gear.ts`、`src/home.ts` |
| 食品替换、配比与营养 | `src/ration.ts`、`src/Mix.tsx`、`src/nutrients.ts`、`src/nutri-data.json` |
| 每日消耗和餐单 | `src/menu.ts`、`src/Meals.tsx` |
| 采购、盘点、持久化与备份 | `src/Inventory.tsx`、`src/HomePage.tsx`、`src/main.tsx` |
| 导航、主题和布局 | `src/Shell.tsx`、`src/useWeb.ts`、`src/*.css` |
| 单文件、离线缓存与部署 | `vite.config.ts`、`scripts/web.mjs`、`scripts/worker.js`、`.github/workflows/ci.yml` |

## 架构决策记录

- 使用项目锁定的 `adr-kit`。安装依赖后运行 `bun run adr:setup` 可在新工作区生成被 Git 忽略的 `.agents/skills/adrkit-*` 技能。已有仓库无需重新初始化。
- 用 `bun run adrkit list` 查看决策目录，按计划修改的路径运行 `bun run adrkit relevant src/useWeb.ts` 或按暂存改动运行 `bun run adrkit relevant --staged`。路径检索只匹配声明了范围的记录，仍需检查标题与说明。用 `bun run adrkit show 1` 阅读 [离线决策](adr/implemented/1-断网后仍可独立盘点和计算物资.md)。
- 遵循 [ADR 指南](adr/README.md)（adr-kit 工具模板，保持英文）。已实施记录是当前约束，提案仍待落地，已拒绝记录保留避坑理由。仅记录能约束未来改动、又难从代码和测试还原的决策。例行改动留给 Git 和测试。
- 参考 `adrkit-propose`、`adrkit-record` 技能。未实施用 `propose`，落地后用 `implement`，补记已落地决策用 `record`。如实填写提出者和决策者。使用中文标题、正文及可检索的 `paths`，保留编号日志。生命周期变化后执行 `bun run adr:validate`。

## 保持各页面的数字一致

- 新方案默认值以 `newPlan()` 为准，人数和天数随输入变化。切换情境复用 `switchMode`，各自保留热量目标。旧存档中的已有设置优先。
- 综合方案假设四种情境择一发生。共用一份常规口粮，默认每人每天 2,500 千卡，避开巧克力。其余物资逐项取最高需求，包括极热用水和七天断炊储备。断炊储备不计入日常餐单。
- 采购、详情、导出和按需生成的矩阵复用 `planner.ts`。新增物资需有唯一稳定 ID、分类、规格、单位、依据与用量函数。变更包装或计量单位时迁移库存或更换 ID，防止旧数量被误读。
- `nut` 依次为每包装千卡、蛋白质、脂肪、碳水和纤维，后四项以克计。按实际食用份额计算营养和消耗，采购时才向上取整。核对整罐安排、替换后的总热量和全期用量。引用成分数据时保留来源、FDC ID、缺失值和估算说明。
- 库存跨情境共享，缺口为 `max(需求 − 已有, 0)`。撤销备齐要保护原库存。浏览餐单只做推演。更改 `ark-v1` 或 JSON 结构时，测试旧备份导入、无效输入拒绝和恢复后重载。

## 界面与离线体验

- 延续 Endfield UI 的紧凑排版、固定桌面侧栏与纸白、烟黑双主题。切换情境和档次时保持控件、工具栏、表头位置稳定。导出与打印留在次级菜单，保留逐项勾选，无需总进度条。
- 同时支持 GitHub Pages 子路径和直接打开 `dist/index.html`。核心计算、盘点与备份在断网时也要可用。避免运行时拉取远程字体、数据或脚本。改动缓存资源时同步检查构建哈希、预缓存清单和更新行为。
- 界面变化较大时，用无个人数据的新浏览器上下文更新 `img/inventory-{light,dark}.png`。截图放在仓库文档目录，避免打入应用。

## 开发与验收

使用 Bun 1.3.14、Node.js 24 和本地 Chrome。首次运行 `bun install --frozen-lockfile`，开发用 `bun run dev`。可用 `bun run hooks:install` 启用仓库提交钩子。

1. 修改代码后执行 `bun run fmt`，检查差异，再用 `bun run check` 验证格式、静态规则、类型与领域测试。计算规则变动时在 `scripts/verify.mjs` 加入对应断言，包装、用水等边界与守恒断言在 `scripts/invariants.mjs`。
2. 目录、默认值或需求变化后运行 `bun run matrix` 并核对结果。矩阵按输入生成，不提交导出文件。CI 通过 `scripts/pipeline.mjs` 核对多组输入的计算结果。
3. 界面、依赖或离线行为变动后执行 `bun run build && bun run smoke`。浏览器测试在 `scripts/smoke.mjs`，覆盖 390、900、1280 像素宽度、离线重载和备份恢复。按需补充交互回归测试。
4. 纯文档改动核对相对链接、图片、命令与实际界面名称。提交前运行 `git diff --check`，检查暂存内容，不提交 `dist/`、依赖目录或个人备份。
5. 推送到 `main` 会触发公开部署。按用户要求区分本地预览与发布。发布时跟踪 CI 和部署结果，并比对线上 HTML 的 `build-revision` 与提交 SHA。报告已执行的检查和未验证项。
