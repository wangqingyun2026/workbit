# Workbit MVP 交付落地计划（复盘 + 路线图）

> **For agentic workers:** 本计划是项目级路线图。Phase 0~2 可用 superpowers:executing-plans 逐任务执行；Phase 3 起每个功能开独立会话，贴 [ai-mvp-completion-sop.md](../../ai-mvp-completion-sop.md) 的 T0~T4 模板执行。任务用 checkbox（`- [ ]`）跟踪，完成即勾。

**Goal:** 把 Workbit 从「P0 核心闭环已通、UI 简化版」推进到「前后端完整、UI 与 `docs/prototype/` 高保真原型 1:1、可直接部署给公司团队使用」的 v1.0 交付态。

**Architecture:** 不动已对齐的 schema（24 表 + 4 迁移）；后端补 8 组缺失 P0 端点（12 个路由）+ 存量端点四铁律横扫；前端按功能垂直收口（UI 1:1 + 交互契约 `app.js` 对齐）；新增「页面级接口映射表」作为薄契约层解决原型多接口问题；最后补关键路径测试 + Docker Compose 部署产物。

**Tech Stack:** Next.js 14 (App Router) · Prisma 5.22 + PostgreSQL 15 · Redis 7 · Tailwind v4 + shadcn/ui · NextAuth (JWT) · Vitest（Phase 5 引入）· Docker Compose（Phase 6）。

**一句话结论：整体完成度约 65%——后端 ~85%、前端骨架 100% 但保真度 ~50%、测试 0%、部署 0%。当前最大风险不是缺功能，是 106 项未提交变更（含全部数据库迁移）没有入库。按本计划 6 个阶段推进，约 10~12 个工作日可达可部署态。**

---

## 1. 复盘：项目进行到哪一步

### 1.1 演进时间线（从 git 历史 + 文档考证）

| 时间 | 事件 | 产物 |
| --- | --- | --- |
| 6/12 | superpowers 头脑风暴 + 初版设计/计划（PRD 之前的旧范式） | `docs/_archive/superpowers/`、`.superpowers/brainstorm/` 信源 HTML |
| 6/15~6/16 | 首批代码落地 + PRD v1.0 合并基线 + 首轮 code review | 旧迁移基线、`docs/reviews/2026-06-15-code-review.md` |
| 6/16~6/24 | **PRD 按 AI-PRD 方法论全面重写 + 人工逐版评审**，v2.0→v4.5（6 轮大修） | `docs/specs/workbit-prd.md`，确立 PRD 为最高信源 |
| 6/26 | schema 全量对齐 PRD，迁移重建基线 | `20260615062806_init` + `20260626054055_align_schema_prd` |
| ~6/28 | 实现 vs PRD v4.5 全量审计：**7 个阻断级 + 11 个重要缺口** | `docs/reviews/审计报告.md` |
| 6/29 | PRD 修订汇总（FR-DASH-004 我发起的、去 manager、审批兜底改阻断等）+ P0 阻断缺口 spec/plan | `docs/reviews/PRD 修订记录汇总（2026-06-29）.md`、`docs/superpowers/plans/2026-06-29-p0-blocker-gap.md` |
| 6/29~7/1 | **P0 阻断计划执行完毕并全部提交**（`23a09b5`..`9d64977` 共 20 个 commit）：三级审批链、任务 pending_approval 审核、创建表单、TaskActionBar、审批中心、全局 Sidebar | 核心闭环「建项目→三级审批→建任务→审核→9 态流转→审批中心」已打通 |
| 6/30 | PRD v4.6：F-TASK-07 多项目关联降级 v1.1，P0 17→16 | PRD 变更记录（**版本头未同步，见 §1.5**） |
| 7/1~7/3 | **大量后续工作未提交**：`ReviewAction.pending` 迁移、`Project.creatorId` 迁移（FR-DASH-004 后端）、`my-initiated`/`transfer` 端点、Tailwind v4 + shadcn 基建迁移、org 弹窗/顶栏修复、**34 页高保真原型 + app.js 交互契约**、两份 SOP | 工作区 106 项变更、73 文件 +7669/-3983 |
| 7/6 | 本复盘 | 本文档 |

### 1.2 分层现状

| 层 | 状态 | 证据 |
| --- | --- | --- |
| **信源层** | ✅ 齐备，⚠️ 有 5 处已确认漂移（§1.5） | PRD v4.6（16 P0 特性）· api-design v1.1（端点级完整，body 按 §9 留待实现期补）· design-spec · schema（已对齐 PRD）· 原型 34 页 + `app.js` · 两份 SOP |
| **数据层** | ✅ 就绪 | 24 表、4 迁移（含 `creatorId`、`ReviewAction.pending`）、seed 22 权限码 × 5 角色；**但迁移目录整体未 git 入库** 🔴 |
| **后端** | 🟡 ~85% | 57 个 route；P0 缺 8 组端点 / 12 个路由（§4 Phase 2 清单）；存量端点未全过「四铁律」校验 |
| **前端页面** | 🟡 骨架 100%、保真 ~50% | 33 个 page.tsx 全存在；相对原型缺弹窗/Tab 计数/批量操作/筛选/空态（SOP §4 状态表） |
| **前端交互** | 🔴 主要缺口 | 看板无 FLOW 门禁、审批走页面跳转而非就地弹窗、无全局 Toast、门禁弹窗（工时/驳回意见/取消原因必填）未实现 |
| **UI 基建** | 🟡 半迁移态（未提交） | Tailwind v4 + `components.json` + `src/components/ui/` 9 个原语已就位；缺 dialog/tabs/select/dropdown-menu/tooltip/textarea（radix 依赖已装，只差生成） |
| **工程门禁** | ✅ | CI（typecheck+lint+build）+ husky（tsc+lint+密钥扫描）+ `.env.example` |
| **测试** | ❌ 0 | PRD Q4 已定向 Vitest + 关键路径，未落地 |
| **部署** | ❌ 0 | 无 Dockerfile / compose / 部署文档 / 生产 seed 策略；已有 `/api/v1/health` + `/api/v1/ready` 可直接做健康检查 |

### 1.3 数字盘点

16 个 P0 特性（52 个 P0 FR）· 57 个 API 路由 · 33 个页面 · 34 个原型页 + `app.js`(~400 行交互契约) + `prototype.css` · 24 张表 / 4 个迁移 / 22 权限码 · 自动化测试 0 · **未提交 106 项（73 文件 +7669/-3983）**。

### 1.4 风险清单（按严重度）

| # | 风险 | 后果 | 对策 |
| --- | --- | --- | --- |
| R1 🔴 | `prisma/migrations/` 四个迁移目录全部未 git 入库（untracked） | 换机器/协作者/误 clean = **数据库无法重建**，schema 与库漂移 | Phase 0.3 第一批提交 |
| R2 🔴 | 73 文件未提交，混合了 6 类不相关变更（迁移/端点/UI 基建/页面修复/文档/原型） | 无回滚粒度；任何一处出错殃及全部 | Phase 0.3 分 7 批提交 |
| R3 🟡 | 信源间漂移已发生 5 处（§1.5），且 SOP §4 状态表基于 6/29 快照、未反映 7 月改动 | AI 会话按过期信源实现 → 错误代码 | Phase 0.4 对齐 + 每 Phase 末更新状态表 |
| R4 🟡 | Tailwind v4 + shadcn 工具链迁移未提交、门禁未验证 | 构建可能是坏的而不自知 | Phase 0.1 先跑三门禁 |
| R5 🟡 | 双余原型目录 `workbit-proto/`、`workbit-interactive-prototype/` 与正典 `docs/prototype/` 并存 | AI 会话拿错视觉基准 | 决策 D1，Phase 0.2 处置 |
| R6 🟢 | 无测试：状态机/审批链/org-scope 回归全靠手测 | 收口期每次改动都可能静默破坏闭环 | Phase 5 |
| R7 🟢 | 无部署产物 | 「能跑」≠「能交付」 | Phase 6 |

### 1.5 已确认的信源漂移点（file:line 级，Phase 0.4 逐项修）

| # | 漂移 | 位置 | 修法 |
| --- | --- | --- | --- |
| A1 | PRD 版本头写 v4.5，变更记录已到 v4.6（2026-06-30） | `docs/specs/workbit-prd.md:3` 及 §0 元信息表 | 版本头/元信息统一 v4.6，最后更新 2026-06-30 |
| A2 | api-design 写 `GET /dashboard/initiated-approvals`，代码是 `dashboard/my-initiated` | `docs/specs/workbit-api-design.md:263` vs `src/app/api/v1/dashboard/my-initiated/route.ts` | 保代码名，改文档（代码已通，文档改一行；见 D2） |
| A3 | api-design 规定「我发起的」按 `creatorId` 过滤，代码项目侧用的是 `ownerId`（负责人可转让，转让后发起人就查不到自己发起的项目了） | `src/app/api/v1/dashboard/my-initiated/route.ts:18` | 改代码 `ownerId` → `creatorId`（迁移 `20260703000000_add_project_creator` 正是为此建的） |
| A4 | api-design 页脚仍关联「PRD v4.5」 | `docs/specs/workbit-api-design.md:332` | 改 v4.6 |
| A5 | CLAUDE.md 状态表滞后：FR-DASH-004 标「⏳ 待实现」（后端端点+迁移实际已建）；schema 对齐表未含 `ReviewAction.pending` 与 `Project.creatorId` 两个新迁移 | `CLAUDE.md` 「当前代码 vs PRD 目标」表 | 刷新两行 + 迁移清单说明 |

---

## 2. 两个方法论决策（回答「原型调多接口，PRD 没定义怎么办」）

### 2.1 原型多接口问题：不补 PRD，也不纯按需推导——建「页面级接口映射表」

三条路对比：

| 方案 | 做法 | 问题 |
| --- | --- | --- |
| A. 基于原型按需调接口 | 每个实现会话现场从原型推导要调哪些端点 | 每次推导结果可能不同 = **持续漂移源**；同一页面两次会话可能调不同端点 |
| B. 补充 PRD | 把每页的接口调用写进 PRD | PRD 80k+ 字再膨胀；且「页面挂载调哪些接口」是实现契约不是业务规则，写进 PRD 违反其自身铁律（契约集中维护、功能描述只引用） |
| **C. 页面级接口映射表（选此）** | 新建薄文档 `docs/specs/workbit-page-api-map.md`：每页一张小表，行 = 「页面区块/交互 → 端点 → 触发时机」 | 无。api-design §9 本就预留「实现阶段 AI 补全」空间，映射表就是它的页面视角落地 |

**为什么 C 成立**：信源分层的缺口恰好在这——PRD 管业务规则、api-design 管单端点契约、design-spec 管视觉、`app.js` 管交互行为，但「**一个页面由哪些端点喂数据**」四者都不管，所以每个会话都在现场发明。把发明结果固化成表，每个功能会话只需装载该页 3~10 行上下文，幻觉面最小。

**表结构（以 dashboard 页真实内容为例，生成时全 34 页照此）**：

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 概览统计卡片 | `GET /api/v1/dashboard/overview` | 页面挂载 | skeleton → 空数据文案 |
| 我的任务列表（Tab 切换） | `GET /api/v1/dashboard/my-tasks` | 挂载 + Tab 切换 | 空态插画 + 「去认领任务」 |
| 待我审批卡片 | `GET /api/v1/dashboard/review-queue` | 挂载 | 「暂无待审批」 |
| 我发起的审批 widget | `GET /api/v1/dashboard/my-initiated` | 挂载 | 「暂无发起中的审批」 |
| 我关注的任务 Tab | `GET /api/v1/dashboard/watched-tasks`（Phase 2 新建） | Tab 激活时懒加载 | 「还没有关注任务」 |

**生成方式**（Phase 0.6 一个会话完成）：AI 逐页读 `docs/prototype/*.html` + `app.js` 的数据区块与按钮，映射到 api-design 端点表；端点不存在的标 `❌缺失`（自动成为 Phase 2 核对清单）；产出后人工抽查 3 页（10 分钟）。**维护约定**：端点增删改时同步本表一行，与 api-design 同 PR 修改。

### 2.2 80k 字 PRD 防漂移：问题不在文档大小，在「每次会话装载多少」

PRD 不需要拆薄、不做切片副本（切片=复制=新漂移源）。执行纪律五条，写进每个会话的 T0 模板（[ai-mvp-completion-sop.md](../../ai-mvp-completion-sop.md) §2 已有雏形，补充如下）：

1. **整本 PRD 永不进上下文**。按 FR-ID 用 Grep 定位段落（如搜 `FR-TASK-022`），只读命中段 ±50 行。
2. **一个会话只做一个 F 特性**（或一个 FR），跨特性需求一律另开会话。
3. 契约行级引用：api-design 读对应端点行、design-spec 读对应组件节、page-api-map 读对应页面表、`app.js` 读对应交互函数（`FLOW`:20 / `FLOW_MODAL`:27 / `NAV`:34 / `toast`:104 / `openModal`:147 / `setTaskStatus`:218 / `illegalReason`:305）。
4. **产出验收对 Gherkin AC**，不对「我觉得实现了」。AC 在 PRD 该 FR 段内，随段落一起装载。
5. 会话结束跑 §4.7 防幻觉自检（无新增字段/枚举/端点/组件/依赖）+ 更新本计划 checkbox。

---

## 3. 决策点汇总（不回复则按推荐默认值执行）

| # | 决策 | 选项 | 推荐默认 |
| --- | --- | --- | --- |
| D1 | 根目录 `workbit-proto/`、`workbit-interactive-prototype/` 处置 | 归档 `docs/_archive/prototype-experiments/` / 直接删除 | **归档**（untracked，删了即永久丢失；正典基准只认 `docs/prototype/`） |
| D2 | 「我发起的」端点命名 | 改代码为 `initiated-approvals` / 改文档为 `my-initiated` | **改文档**（代码已通并被前端引用，文档改一行成本最低） |
| D3 | `pause`/`resume`（FR-TASK-026/027）与看板拖拽是否入 v1.0 | 做 / 推 v1.1 | **pause/resume 做**（9 态完整性 + FR-TASK-023 进度 UI 依赖 paused 灰显）；**看板以「FLOW 门禁 + 按钮流转」为验收标准**，拖拽手势 @dnd-kit 已装、顺手实现但不阻塞验收 |
| D4 | 全局 Toast 实现 | 引 sonner / 手写 Provider | **手写**（对齐 `app.js` `toast(msg,type,sub)` 4 型 + 3s/5s 自动消失；不新增依赖，符合 §4.7） |
| D5 | 部署形态 | Docker Compose 三容器 / Windows 裸机 PM2 / 公司现有平台 | **Docker Compose**（pg15+redis7+app，一键起落、升级回滚干净）。**需要你提供：目标服务器 OS、有无 Docker、内网域名/端口** |
| D6 | 测试范围 | 仅 4 个核心模块 / 追覆盖率 | **仅 4 个核心模块**（task-machine / project-approval / org-scope / permissions）+ SEC 越权脚本化，不追覆盖率 |

---

## 4. 落地路线图

```mermaid
flowchart LR
  P0["Phase 0<br/>工作区收口+信源对齐<br/>1天"] --> P1["Phase 1<br/>全局地基<br/>1天"]
  P1 --> P2["Phase 2<br/>后端横扫<br/>1.5天"]
  P2 --> P3["Phase 3<br/>前端垂直收口 UI 1:1<br/>5天"]
  P3 --> P4["Phase 4<br/>全局验收<br/>1天"]
  P4 --> P5["Phase 5<br/>自动化测试<br/>1.5天"]
  P5 --> P6["Phase 6<br/>部署交付+UAT<br/>1天+1周试运行"]
```

> 用时按「每工作日 4~6 个有效 AI 会话 + 人工验收 1~2h」估。Phase 2 与 Phase 1 可部分并行（不同会话）。

### Phase 0：工作区收口 + 信源对齐（最高优先，今天就做）

> 结束可验证：`git status` 干净；CI 三门禁绿；5 处漂移修完；page-api-map 存在；master 含全部工作。

- [ ] **0.1 门禁基线**：`npm run typecheck && npm run lint && npm run build` 跑通。Tailwind v4 迁移若有破绽在此暴露，修绿为止（本步之前不做任何提交）。
- [ ] **0.2 垃圾清理与归档**：删除调试残留 `.dev.log`、`org-modal-fix.png`、`topbar-current.png`、`scripts/dashboard_shot.png`、`scripts/recon_shot.png`、`scripts/recon.py`、`scripts/login_test.py`；`.gitignore` 追加 `.obsidian/`、`.playwright-mcp/`、`.trae/`、`.dev.log`；按 D1 归档 `workbit-proto/` + `workbit-interactive-prototype/` 到 `docs/_archive/prototype-experiments/`。
- [ ] **0.3 分 7 批提交**（每批过 husky，顺序即依赖序）：
  1. `chore(prisma): commit migration baseline + schema + seed`——`prisma/migrations/` 全部 4 个目录 + `schema.prisma` + `seed.ts`（**R1 解除**）
  2. `feat(dashboard): my-initiated tracking + project transfer endpoint`——`src/app/api/v1/dashboard/my-initiated/` + `src/app/api/v1/projects/[id]/transfer/` + `approvals/page.tsx` 相关改动
  3. `chore(ui): tailwind v4 + shadcn foundation`——`package.json` + `package-lock.json` + `postcss.config.js` + `components.json` + `src/components/ui/` + `src/lib/utils.ts` + `globals.css`
  4. `fix(pages): org/topbar/project/task page fixes`——其余 `src/**` 修改
  5. `docs(specs): PRD v4.6 + api-design + design-spec revisions`（含 0.4 的漂移修复）
  6. `docs(sop): ai-sop + mvp-completion-sop + reviews + templates`
  7. `docs(prototype): hi-fi prototype 34 pages + interaction contract`——`docs/prototype/`
- [x] **0.4 修 5 处漂移**（2026-07-13）：A1/A4/A5 已改，A3 改代码一行（`ownerId`→`creatorId`），A2 核实已被此前会话修复；另发现并修第 6 处——CLAUDE.md lint 策略描述过时（`no-explicit-any` 实为 warn 非 error，存量约百处，Phase 2.2 收敛后升回）。
- [x] **0.5 刷新 SOP §4 状态表**（2026-07-13）：F-DASH-01/PROJ-01/TASK-08/09/10/11 后端列 →✅（12 组缺失端点已全部落地）；pause/resume scope 按 D3 已决注记。
- [x] **0.6 生成 `docs/specs/workbit-page-api-map.md`**（2026-07-13，34 页全量 + 全局壳；❌缺失 6 项汇总见文档尾）。**待人工抽查 dashboard / task-detail / project-board 三页。**
- [ ] **0.7 合入主干**：`feat/p0-blocker-gap` PR → `master`，打 tag `v1.0.0-m1`。此后每 Phase 一个分支（`feat/m2-foundation`、`feat/m3-backend-sweep`…），Phase 完成即合入。

**AC**：新 clone 仓库 → `npm install && npm run db:reset && npm run dev` 一次成功登录 `admin@company.com`。

> **⚠️ 口径变更（2026-07-13）**：Phase 1~3 已被 [2026-07-13-ui-1to1-plan.md](2026-07-13-ui-1to1-plan.md) 取代——范围扩为全部 34 原型页 1:1 + v1.1 特性提前 + 缺失端点做通（用户已拍板）。以下 Phase 1~3 仅存档参考，执行以新计划 Phase B~E 为准；Phase 4~6 不变。

### Phase 1：全局地基（SOP §3，全功能受益，一次做对）

> 结束可验证：任一页面可触发 Toast 与门禁弹窗；所有页面共享壳（侧边栏+顶栏面包屑）；范围外页面已处置。

- [ ] **1.1 生成缺失 shadcn 原语**：`npx shadcn@latest add dialog tabs select dropdown-menu tooltip textarea` → `src/components/ui/`（radix 依赖已在 package.json，无新增依赖）。
- [ ] **1.2 全局 Toast Provider**（D4 手写）：`src/components/ui/toast.tsx` + layout 挂载。契约对齐 `app.js:104`——`toast(msg, type, sub)`，type ∈ success/warning/danger/info，success 3s / danger·warning 5s 自动消失，带副标题。
- [ ] **1.3 通用门禁弹窗 `src/components/common/GatedDialog.tsx`**：受控 Dialog + 必填字段校验 + 提交回调。供 submit（actualHours 必填）/ reject（comment 必填）/ pause（pauseReason 必填）/ cancel（reason 必填）/ 项目审批（驳回 comment 必填）五处复用，替换现有 `prompt()` 简化实现。
- [ ] **1.4 全局壳校准**：`Sidebar.tsx` NAV 项与 `app.js:34` `NAV`（10 项）数据对齐 + 徽标（待审批数）+ active 态；顶栏补面包屑（对齐 `buildCrumb`，按路由生成、逐级可点）+ 全局搜索入口 + 通知铃（未读数）。
- [ ] **1.5 范围外页面处置**（§4.7 R1/R3）：`src/app/tasks/templates/`、`src/app/projects/templates/`（PRD §1.3 无任务/项目模板特性）→ 删除页面与入口；`projects/[id]/timeline`（F-PROJ-06 v1.1）与 `analytics/export`（F v1.2）→ 保留文件但从导航移除入口、页面顶部加「v1.1 规划中」横幅。
- [ ] **1.6 提交**：每小项一 commit，Phase 末 push + CI 绿。

**AC**：`npm run build` 绿；任意页面刷新后侧边栏/顶栏在位；Toast 四种类型可触发；GatedDialog 空提交被必填校验拦下。

### Phase 2：后端横扫（补 9 端点 + 存量四铁律校验）

> 结束可验证：api-design 端点清单与 `src/app/api/v1/**` 路由 1:1；越权抽测返回 403/409。

- [ ] **2.1 新建缺失 P0 端点（8 组 / 12 个路由文件）**——权限以 api-design 对应行为准（已核行号），新码需同步 `seed.ts`：

| 端点（api-design 行锚点） | FR | 权限（api-design 原文） | 一句话逻辑 |
| --- | --- | --- | --- |
| `POST /projects/:id/cancel`（:125） | FR-PROJ-016 | `project:archive`（owner） | active→cancelled，级联取消在途任务 |
| `GET /projects/:id/copy`（:126，**GET 非 POST**） | FR-PROJ-017 | 原创建人 | 返回 rejected 项目表单数据，前端预填新建页重新提交 |
| `GET /tasks/assign-check`（:226） | FR-TASK-022 | `task:assign` | 返回 `{ timeConflicts, workloadLevel, risks }` |
| `POST /tasks/:id/progress`（§4.4，执行时读对应行取权限） | FR-TASK-023 | 见 §4.4 | in_progress/paused 记工时流水（TaskProgressLog） |
| `POST+GET /projects/:id/tags`（:232-233） | FR-TASK-025 | `project:edit`（owner）/ 项目成员可见 | 项目标签创建 / 列表 |
| `POST /tasks/:id/tags` + `DELETE /tasks/:id/tags/:tagId`（:234-235） | FR-TASK-025 | `task:edit` | 任务打标（多标签）/ 移除标签 |
| `POST+DELETE /tasks/:id/watch`（:247-248）+ `GET /tasks/:id/watchers`（:249） | FR-TASK-028 | `task:view`（org-scope 可见） | 关注/取消/关注者列表；状态变更站内通知关注者（去重） |
| `GET /dashboard/watched-tasks`（:264） | FR-TASK-029 | 登录 | 我关注的任务，最后更新倒序，不可见标注 |
| `POST /tasks/:id/pause` + `POST /tasks/:id/resume`（:197-198，D3） | FR-TASK-026/027 | 任务负责人/owner，pauseReason 必填 | in_progress↔paused，走 `task-machine.ts`；暂停冻结进度、不计逾期扫描 |

- [ ] **2.2 存量端点四铁律横扫**（按模块分 5 个会话，贴 SOP T1 模板）：① 写操作首行 `requirePermission`；② 列表 where 叠 org-scope filter；③ 状态流转走 `task-machine.ts` 不硬编码；④ 响应用 `api-response.ts` helper。分组：AUTH+ORG / PROJ / TASK / DASH+CAL / ANALYTICS+NOTI+SYS。每会话输出「改动清单 + 覆盖 SEC 编号」。
- [ ] **2.3 端点清单对账**：拉 api-design 全部端点行 vs `Glob src/app/api/v1/**/route.ts`，出三列表（文档有代码无 / 代码有文档无 / 两侧同名不同义），清零。
- [ ] **2.4 seed 权限映射核对**：22 码不变前提下确认新端点全部命中现有码映射；`npm run db:reset` 重灌验证。

**AC**：`typecheck`/`lint`/`build` 绿；用普通成员 token 请求 `POST /projects/[id]/cancel`（非 owner）返回 403；对 completed 任务调 `/pause` 返回 409；page-api-map 中 `❌缺失` 标记清零。

### Phase 3：前端垂直收口（UI 1:1 + 交互契约，核心工作量）

> 每批 = 1 个功能域，每功能贴 SOP T2（UI 1:1）→ T3（交互）→ T4（验收）三连。**1:1 判定 = MCP preview 截图对照原型 + `preview_inspect` 校颜色/间距，不靠肉眼**。语义色只用 shadcn 令牌 + `--task-*` 状态色（`globals.css` 已桥接，勿破坏）。

| 批次 | 特性 | 页面路由 | 原型基准（docs/prototype/） | 已知差距（收口点） |
| --- | --- | --- | --- | --- |
| - [ ] 3.1 | F-AUTH-01 | `/login`、修改密码 | `login.html` | 表单校验/loading 态、修改密码弹窗 |
| - [ ] 3.2 | F-DASH-01 | `/dashboard`、`/approvals` | `dashboard.html`、`approvals.html`、`approval-result.html` | **就地审批 Dialog（现为跳转）**、Tab 计数、批量审批条、筛选、各 widget 还原、我发起的三级进度条复用 `ApprovalProgress` |
| - [ ] 3.3 | F-ORG-01/02/03 | `/org`、`/org/departments/*`、`/org/users/*`、`/org/roles` | `org.html`、`dept-detail.html`、`user-detail.html`、`roles.html` | 部门树控件、新建/编辑部门弹窗、邀请/角色分配/部门调动弹窗、权限矩阵勾选 UI |
| - [ ] 3.4 | F-PROJ-01/02/04/05 | `/projects`、`/projects/new`、`/projects/[id]`、`/projects/[id]/board`、`/projects/[id]/settings`、`/projects/archived` | `projects.html`、`project-new.html`、`project-board.html`、`project-settings.html`、`projects-archived.html` | 取消确认弹窗 + 复制重提入口（接 2.1 新端点）、添加成员弹窗（跨部门邀请）、转让弹窗、三级审批进度条核对 |
| - [ ] 3.5 | F-TASK-01/02/06 | `/tasks`、`/tasks/new`、`/tasks/[id]`、看板 | `tasks.html`、`tasks-board.html`、`task-detail.html`、`task-new.html` | **看板 FLOW 门禁**（合法目标列高亮、非法转换 `illegalReason` toast、需门禁的转换先弹 GatedDialog 再调状态端点，非裸 `/move`）、TaskActionBar 的 `prompt()` 全部换成员选择/门禁 Dialog、子任务内联表单（≤3 层）、审核就地弹窗 |
| - [ ] 3.6 | F-TASK-09/10/08/11 | 任务详情内面板 | `task-detail.html` 对应区块 | 指派冲突黄色风险面板 + 冲突列表 + 红色确认按钮、进度/工时流水侧栏（paused 灰显）、标签选择器 + 筛选、关注按钮 + 工作台关注 Tab |

**存量 P1/P2 页面策略**（calendar / analytics / notifications / logs / settings / profile）：**可用即可，不投入 1:1 还原**（属 v1.1/v1.2 范围）。仅保证：导航可达、不 404、不控制台报错、共享壳生效。

**每批 AC**（T4）：该 FR 全部 Gherkin Scenario 过（MCP preview 点击流）+ `preview_console_logs` 无 error + 三门禁绿 + 与原型截图并排对照无结构性差异。

### Phase 4：全局验收

- [ ] **4.1 P0 AC 跑批**：PRD §7 的 52 个 P0 FR 逐条过 Gherkin Scenario，结果记录到 `docs/reviews/2026-07-15-uat-p0.md`（按实际执行日命名，通过/失败/证据截图）。
- [ ] **4.2 越权矩阵**：PRD §11.3 SEC-01~35 逐条构造（普通成员/dept_leader/system_admin/非当前级审批人/终态操作），断言 403/409。
- [ ] **4.3 五角色端到端剧本**：写 `docs/uat-script.md`——company_head/system_admin/dept_leader/project_owner/member 各一条核心旅程（如 member 建项目→三级审批→建任务被审核→执行→提交→owner 验收→复盘页可见），供公司团队 UAT 复用。
- [ ] **4.4 NFR 冒烟**：按 PRD §9 的量化值抽测（列表分页大数据量、审批链接口时延）；PWA `manifest.json` 可安装性检查（Q7：v1.0 仅 manifest 占位，确认不报错即可）。

**AC**：uat-p0 记录 0 个 P0 失败项；SEC 用例 0 穿透。

### Phase 5：自动化测试（D6 范围，防收口期回归）

- [ ] **5.1 Vitest 接入**：`npm i -D vitest`（唯一新增依赖，需在会话中明示）+ `npm run test` script + CI 加 test job。
- [ ] **5.2 纯逻辑单测**：`src/lib/task-machine.ts`——9 态合法/非法转换全矩阵断言（与 `app.js` `FLOW` 一致性断言）。
- [ ] **5.3 集成测试（测试库）**：`project-approval.ts`（三级链生成：普通成员三级/同人塌缩/company_head 免审/空链阻断）、`org-scope.ts`（上级可见下级、成员项目内互见、越权不可见）、`permissions.ts`（22 码 × 5 角色抽样 + system_admin 非超管断言）。用独立 `DATABASE_URL` 测试库跑。
- [ ] **5.4 SEC 脚本化**：把 4.2 的越权用例固化为可重复脚本（fetch 断言 401/403/409），纳入发布前 checklist。

**AC**：CI 四门禁（typecheck/lint/build/test）全绿。

### Phase 6：部署交付（D5 默认 Docker Compose）

- [ ] **6.1 构建产物**：`next.config.js` 加 `output: 'standalone'`；多阶段 `Dockerfile`（deps→build→runner，含 `prisma generate`）；`docker-compose.yml`（postgres:15 + redis:7 + app，healthcheck 用现成 `/api/v1/health`、`/api/v1/ready`，volume 持久化 pg 数据）。
- [ ] **6.2 生产 seed 策略**：改造 `prisma/seed.ts` 支持 `SEED_MODE=prod`——只灌权限码/角色/根部门/company_head 初始账号（强制首登改密），不灌 demo 数据；默认模式保持现状供开发。
- [ ] **6.3 环境清单**：`.env.production.example`——`DATABASE_URL` / `REDIS_URL` / `NEXTAUTH_URL`（内网域名）/ `NEXTAUTH_SECRET`（≥32 字节，生成命令见 CLAUDE.md）/ `FEISHU_*`（`src/lib/feishu.ts` 所需 webhook/app 凭据，v1.1 启用可留空）。
- [ ] **6.4 反代与备份**：内网 HTTPS 用 Caddy（配置 3 行）或公司现有 Nginx；`pg_dump` 每日定时备份 + 保留 14 天 + 恢复演练一次。
- [ ] **6.5 部署手册 `docs/deploy.md`**：安装 → 迁移（`npm run db:deploy`）→ seed → 启动 → **升级流程**（git pull → build → migrate deploy → 重启，数据不丢）→ 回滚 → 备份恢复，每步带确切命令。
- [ ] **6.6 UAT 试运行**：3~5 人真实使用 1 周（用 4.3 剧本引导），bug 走「审计报告式」清单收敛，收敛后全员开放，打 tag `v1.0.0`。

**AC**：一台干净服务器按 `docs/deploy.md` 从零到可登录 ≤30 分钟；升级演练一次数据无损。

---

## 5. 里程碑时间轴

```mermaid
gantt
  dateFormat  YYYY-MM-DD
  title Workbit v1.0 交付（假设 7/7 启动，每日 4~6 个 AI 会话）
  section 收口
  M1 Phase0 工作区收口+信源对齐 :m1, 2026-07-07, 1d
  section 建设
  M2 Phase1 地基 :m2, 2026-07-08, 1d
  M2 Phase2 后端横扫 :m2b, 2026-07-08, 2d
  M3 Phase3 前端垂直收口 :m3, 2026-07-10, 5d
  section 交付
  M4 Phase4 全局验收 :m4, 2026-07-15, 1d
  M4 Phase5 自动化测试 :m5, 2026-07-16, 2d
  M5 Phase6 部署产物+上线 :m6, 2026-07-18, 1d
  M5 UAT 试运行 :m7, 2026-07-19, 7d
```

正式全员开放预期 **7/27 前后**。若压缩：Phase 5 可与 UAT 并行（风险：试运行期回归靠手测）。

---

## 6. 执行方式与纪律

1. **会话切分**：Phase 0~2 按 task 切；Phase 3 按「功能 × T2/T3/T4」切，一个会话只装载一个功能的最小信源集（§2.2 五条纪律 + SOP T0 模板）。
2. **提交纪律**：每 task 一 commit（husky 门禁）；每 Phase 一分支，完成即 PR 合 master + CI 绿 + 打里程碑 tag。
3. **计划即看板**：每个会话结束勾本文件 checkbox；Phase 结束刷新 CLAUDE.md 状态表与 SOP §4 表——**三处状态不允许漂移超过一个 Phase**。
4. **变更走信源**：实现中发现 PRD/api-design 错漏 → 先改信源文档（附一行变更记录）再改代码，禁止「代码先行文档后补」。
5. **验收唯一标准**：PRD Gherkin AC + SEC 矩阵 + 原型截图对照，三者全过才勾 DoD。
