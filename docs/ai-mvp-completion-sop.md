# Workbit MVP 收口 SOP（AI 驱动实现）

> **承接** [ai-sop.md](ai-sop.md)（信源分层 / 速查表 / 三场景工作流 / 防幻觉护栏——**只引用不复制**）。
> **目的**：把 MVP 从"骨架已搭"推到 **① UI 与原型 1:1 · ② 后端功能逻辑完整无 bug · ③ 页面跳转/弹窗/交互正确** 的完整可交付。
> **用法**：每个功能开一个 AI 会话 → 贴 §2 的 `T0` 装载上下文 → 按 §1 循环 `verify → fix → restore → wire → accept` 收口 → 过 §6 DoD 才算完成。
> **信源**：PRD [workbit-prd.md](specs/workbit-prd.md) · API [workbit-api-design.md](specs/workbit-api-design.md) · 设计 [workbit-design-spec.md](specs/workbit-design-spec.md) · 数据 [../prisma/schema.prisma](../prisma/schema.prisma) · **交互契约 [../docs/prototype/app.js](prototype/app.js)** · 视觉基准 `docs/prototype/*.html`。

---

## 0. 现状与工作性质（先读，定调）

**这是"校验 + 补全 + 还原"，不是从零 greenfield。**

| 层 | 现状 | 收口重点 |
| --- | --- | --- |
| 后端 | ~85% 建成：`src/app/api/v1/**` 全套 + `src/lib` 基建齐全（auth/permissions/org-scope/task-machine/project-approval/api-response） | 校验正确性 + 补 7 个缺失 P0 端点（见 §4） |
| UI | 全部页面已存在，但相对原型**简化**（缺 Tab 计数 / 批量条 / 筛选弹窗 / 部分空态） | 逐页还原到 1:1（§2 `T2`） |
| 交互 | 部分缺失：看板无 FLOW 门禁、审批走跳转而非就地弹窗、缺全局 Toast/Dialog | 按 `app.js` 契约补齐（§2 `T3` + §5 映射表） |
| 颜色 | **已解决**：`src/app/globals.css` 已把 shadcn 语义令牌桥接到 design-spec 暗色调色板（`--background:#0f1117`/`--card:#1a1d26`/`--primary:#6366f1`）+ 全 9 个 `--task-*` 状态色 | **勿破坏**；直接用语义令牌，1:1 差距不在换肤 |

---

## 1. 核心循环：verify → fix → restore → wire → accept

```mermaid
flowchart LR
  F0["Phase 0 一次性地基<br/>shadcn 原语 / Toast / doc↔code 对齐"] --> P{"按 RICE 取下一个功能"}
  P --> V["1 校验后端<br/>契约+逻辑+org-scope+状态机+SEC"]
  V --> B["2 修/补后端<br/>bug + 缺失端点 + seed 权限"]
  B --> U["3 还原 UI 1:1<br/>布局/组件/9态 vs 原型+design-spec"]
  U --> I["4 还原交互<br/>弹窗/Tab/Toast/看板门禁 vs app.js"]
  I --> A["5 验收<br/>typecheck+lint+build / preview 比对 / AC / SEC"]
  A -->|通过| P
  A -->|不通过| B
```

每功能一竖切，5 步走完再下一个。**后端可先横扫打地基**（Phase 0 + 各功能第 1~2 步集中做，把契约打到全绿），UI/交互再按功能垂直收口。

---

## 2. 提示词模板（可复用，`[]` 处替换）

### T0 · 会话上下文装载（每个功能会话开头必贴）

```
你在实现 Workbit MVP 的 [功能名 / F-XXX / FR-ID]。硬约束：
- 信源（只读不粘贴）：业务规则 PRD §7 [FR-ID]；API body docs/specs/workbit-api-design.md §[x]；
  UI 令牌 docs/specs/workbit-design-spec.md §2/§7/§9；数据模型 prisma/schema.prisma；
  交互契约 docs/prototype/app.js + 视觉基准 docs/prototype/[page].html。
- 护栏 PRD §4.7：不新增 字段/枚举/端点/组件/依赖；枚举传成员不传字面量；
  写接口首行 requirePermission(user.id,'<code>')；列表 where 必叠 org-scope filter。
- 视觉：用 shadcn 语义令牌（bg-background/bg-card/bg-primary/text-foreground）+ 已桥接的
  --task-* 状态色（src/app/globals.css）；状态/优先级色取 PRD §6.2 枚举表；不写裸 hex。
- 只做 §1.3 In-Scope P0。先只读信源，输出"后端/UI/交互 vs 原型"的差距清单，等我确认再改。
```

### T1 · 后端端点校验 + 修复/补全

```
校验并修复/补全 [FR-ID] 的后端 src/app/api/v1/[...]/route.ts（无则新建）：
1. 逐字段对照 api-design §[x] 核 request/response body、错误码、权限码。
2. 四点铁律：① 写操作首行 requirePermission('<code>')；② 列表 where 叠
   buildOrgScopeFilter / buildTaskScopeFilter（src/lib/org-scope.ts）；
   ③ 状态流转经 src/lib/task-machine.ts（不硬编码状态判断）；④ 响应用 src/lib/api-response.ts helper。
3. 核 PRD §11.3 相关 SEC 用例：越权→403，非法状态→409，并发→乐观锁 409。
4. 新建端点须同步补 prisma/seed.ts 的 PERMISSIONS / ROLE_PERMISSION_MAP（若引入新码）。
5. npm run typecheck 通过。输出：改动清单 + 覆盖的 SEC/AC 编号。
```

### T2 · UI 1:1 还原

```
把 [路由] 页面还原到与 docs/prototype/[page].html 1:1（布局/组件/间距/文案/空态）：
1. 并排读 prototype HTML 与现 page.tsx，列出结构/组件/文案差异表。
2. 缺失原语先生成：npx shadcn@latest add dialog tabs select dropdown-menu tooltip。
3. 按 design-spec §7 组件规范还原：卡片/表格/Tab（带计数徽标）/标签状态点/头像/分页/树。
4. 颜色只用语义令牌 + --task-* 状态色；不新增组件类型（§4.7 R7）。
5. 覆盖 design-spec §9 九态（默认/hover/active/focus/disabled/loading/空/错误/无权限）。
6. 用 MCP preview 比对：preview_start → preview_screenshot [路由] → 对照 prototype 截图逐差异修到一致；
   preview_inspect 校验颜色/间距等精确样式（勿只靠肉眼截图）。
```

### T3 · 交互还原（页面跳转 + 弹窗 + 状态流转）

```
把 [路由] 交互还原到与 docs/prototype/app.js + [page].html 一致：
1. 从 app.js 提取该页交互契约：openModal/closeModal、data-tab（含计数）、toast(type)、
   表单 data-validate 规则（req/email/min/hours）、（看板）FLOW / FLOW_MODAL / illegalReason。
2. React 等价实现：shadcn Dialog 承接门禁弹窗——
   submit→actualHours 必填 / reject→comment 必填 / pause→pauseReason 必填 / cancel→reason 必填；
   Tabs 带计数；全局 Toast provider 承接 toast()；表单失焦+提交双校验。
3. 看板：仅 FLOW 内的目标列高亮可放；非法转换出 illegalReason 文案 toast；
   需门禁的转换先弹 Dialog 收字段、再调对应状态端点（不是裸 /move）。
4. 跳转/弹窗关闭后数据刷新正确（乐观更新或重拉）。
5. 用 MCP preview 走点击流：preview_click / preview_fill 跑关键路径，preview_console_logs 无报错。
```

### T4 · 验收（收口该 FR）

```
对 [FR-ID] 跑验收：
1. PRD §7 该 FR 的 Gherkin Scenario 逐条用 MCP preview 验证。
2. PRD §11.3 该功能 SEC 越权用例：构造越权/非当前级/终态请求，断言 403/409。
3. npm run typecheck && npm run lint && npm run build 全绿。
4. §4.7 R1~R11 自检 + docs/ai-sop.md §7 提交前清单逐项勾。
5. 输出：通过的 AC/SEC 列表 + 残留问题（若有，回 T1/T2/T3）。
```

---

## 3. Phase 0 一次性地基（先做，全功能受益）

1. **生成缺失 shadcn 原语** → `src/components/ui/`：`dialog` `tabs` `select` `dropdown-menu` `tooltip`（依赖已在 package.json）。
2. **全局 Toast provider**：对齐 `app.js` `toast(msg,type,sub)`（success/warning/danger/info + 副标题 + 自动消失：success 3s / danger·warning 5s）。
3. **门禁弹窗通用组件**：受控 Dialog + 必填校验 + 提交回调，供 submit/reject/pause/cancel/审批复用（一处实现，多处调用）。
4. **全局壳校准**：`src/components/layout/Sidebar.tsx` 对齐 `app.js` `NAV` 10 项 + 徽标 + active 态；顶栏面包屑 / 搜索 / 通知铃。
5. **doc↔code 端点对齐**：定 `dashboard/my-initiated`（现代码）vs `initiated-approvals`（api-design §5）唯一名——二选一并两侧统一；核 `review-queue?type=all|project|task` 参数落地。
6. **范围核对（§4.7 R1/R3）**：`tasks/templates`、`projects/templates`、`projects/[id]/timeline`、`analytics/export/page.tsx` 逐一比对 §1.3——In-Scope 保留，否则删或标 v1.x。

---

## 4. 逐功能待办清单（✅ 完成 · 🟡 简化待还原 · ❌ 缺失待建）

| 特性（§1.3 P0） | 后端 | UI | 交互 | 关键缺口 |
| --- | :-: | :-: | :-: | --- |
| F-AUTH-01 认证会话 | ✅ | 🟡 | 🟡 | login 校验/loading 态、修改密码弹窗 |
| F-DASH-01 工作台+审批中心 | ✅ | 🟡 | ❌ | 就地审批 Dialog（现跳走）；Tab 计数/批量/筛选；工作台各 widget（`watched-tasks`/`my-initiated` 已建） |
| F-ORG-01 部门树 | ✅ | 🟡 | 🟡 | 树控件还原、新建/编辑部门弹窗 |
| F-ORG-02 用户管理 | ✅ | 🟡 | 🟡 | 邀请/详情弹窗、角色分配、部门调动 |
| F-ORG-03 角色权限 | ✅ | 🟡 | 🟡 | 权限矩阵勾选 UI |
| F-PROJ-01 项目CRUD+取消+复制 | ✅ | 🟡 | 🟡 | 取消确认弹窗、复制预填（`cancel`/`copy` 端点已建，四铁律校验待后端横扫） |
| F-PROJ-02 项目成员 | ✅ | 🟡 | 🟡 | 添加成员弹窗（owner 跨部门邀请） |
| F-PROJ-04 三级审批 | ✅ | 🟡 | 🟡 | 三级进度条 UI（`ApprovalProgress` 已有，核对）、审批弹窗 |
| F-PROJ-05 负责人转让 | ✅ | 🟡 | 🟡 | 转让弹窗（`/transfer`） |
| F-TASK-01 任务CRUD+子任务3层 | ✅ | 🟡 | 🟡 | 子任务内联表单（≤3 层，第4层拒）、详情页 |
| F-TASK-02 状态机9态+门禁 | ✅ | 🟡 | ❌ | **`KanbanBoard` 补 FLOW/FLOW_MODAL/illegalReason + `@dnd-kit`**；`TaskActionBar` 门禁弹窗 |
| F-TASK-06 任务审核 | ✅ | 🟡 | 🟡 | pending_approval 审核就地弹窗 |
| F-TASK-09 指派冲突检测 | ✅ | ❌ | ❌ | 冲突提示 UI（`assign-check` 端点已建） |
| F-TASK-10 任务进度更新 | ✅ | ❌ | ❌ | 进度/工时弹窗（`progress` 端点已建） |
| F-TASK-08 任务标签 | ✅ | ❌ | ❌ | 标签选择器（task+project `tags` 端点已建，`TagSelector`/`TagManager` 组件在） |
| F-TASK-11 任务关注 | ✅ | ❌ | ❌ | 关注按钮/工作台关注列表（`watch`/`watchers`/`watched-tasks` 端点已建） |

**缺失 P0 端点已全部建齐（2026-07 落地，未过四铁律横扫）**：
`projects/[id]/cancel` · `projects/[id]/copy` · `tasks/assign-check` · `tasks/[id]/progress` · `tasks/[id]/tags` + `projects/[id]/tags` · `tasks/[id]/watch` + `tasks/[id]/watchers` + `dashboard/watched-tasks` · `tasks/[id]/pause` + `resume`。存量+新建端点统一在交付计划 Phase 2.2 过四铁律（requirePermission / org-scope / task-machine / api-response）。

> **scope 已决（交付计划 D3）**：`tasks/[id]/pause` + `resume`（FR-TASK-026/027）入 v1.0——9 态完整性 + FR-TASK-023 进度 UI 依赖 paused 灰显；端点已建。

---

## 5. 交互还原契约（`app.js` → React 等价映射）

原型交互全在 [docs/prototype/app.js](prototype/app.js)，React 侧按此表逐条对齐（**行为一致优先于实现方式**）：

| 原型机制（app.js） | 行为 | React 等价 |
| --- | --- | --- |
| `renderShell` / `NAV`（10 项） | 侧边栏 + 徽标 + active 高亮 | `layout/Sidebar.tsx`（数据同源，勿硬编码） |
| `buildCrumb` | 多级面包屑，每级可点 | 顶栏面包屑组件（按路由生成） |
| `toast(msg,type,sub)` | 4 型 + 副标题 + 自动消失 | 全局 Toast provider（§3.2） |
| `openModal/closeModal` + overlay + **Esc** + `[data-close]` | 模态开合 | shadcn `Dialog`（含 onOpenChange/Esc） |
| `openDrawer/closeDrawer` | 抽屉开合 | shadcn `Sheet`/`Dialog` 侧滑变体 |
| `data-tab-group`/`data-tab`/`data-tab-content` | Tab 切换 + 计数 | shadcn `Tabs` + 计数徽标 |
| `data-validate`（req/email/min/**hours>0**）| 失焦 + 提交双校验 | 受控表单 onBlur+onSubmit 校验 |
| `FLOW` | 合法直转表（9 态） | 看板/详情按钮门禁的唯一数据源（对齐 `src/lib/task-machine.ts`） |
| `FLOW_MODAL` | `in_progress>in_review`=submit·`in_review>rejected`=reject·`in_progress>paused`=pause | 触发对应门禁 Dialog 收必填字段再提交 |
| `illegalReason(from,to)` | 非法转换文案 | 非法拖拽/点击时 toast('danger', reason) |
| `setTaskStatus` / `confirmTask` / `appendProgressLog` | 详情页切按钮组 + 进度日志追加 | `TaskActionBar` 状态驱动按钮 + 提交后刷新 |
| `setupBoard` 拖拽门禁 | 仅合法目标列高亮可放 | `@dnd-kit`（已装）+ FLOW 校验 + drop 高亮 |
| `setupLoginPage` / `setupProjectNew` | 登录→dashboard；建项目→三级审批结果 | 提交成功后 `router.push` + Toast |

---

## 6. 验收 / DoD（每功能收口标准）

- [ ] `npm run typecheck` + `npm run lint` + `npm run build` 全绿
- [ ] MCP preview 与 `docs/prototype/[page].html` 视觉比对一致（`preview_screenshot` + `preview_inspect` 校精确样式）
- [ ] PRD §7 该 FR 全部 Gherkin AC 通过
- [ ] PRD §11.3 相关 SEC 越权用例返回预期 403/409
- [ ] §4.7 R1~R11 防幻觉自检 + [ai-sop.md](ai-sop.md) §7 提交前清单勾完
- [ ] 无新增越界字段/枚举/端点/组件/依赖

---

## 7. 会话驱动速查（何时用哪个模板）

| 我要做… | 贴的模板 | 完成信号 |
| --- | --- | --- |
| 开始一个功能 | `T0`（装载）→ AI 先出差距清单 | 差距清单已确认 |
| 建/修一个 API 端点 | `T1` | typecheck 绿 + SEC/AC 标注 |
| 让某页面长得和原型一样 | `T2` | preview 截图比对一致 |
| 让弹窗/Tab/看板/跳转对 | `T3` | preview 点击流无报错 |
| 收口一个功能 | `T4` | DoD 全勾，可提交 |

**推进顺序（混合）**：Phase 0 地基 → 后端横扫（先清 7 个 ❌ 端点 + `T1` 校已建端点）→ 按 §1.4 RICE 优先级逐功能 `T2→T3→T4` 垂直收口 → 每功能一提交（husky：tsc+lint+密钥扫描），保持可运行。

---

## 附：环境与运行

- **前置**：PostgreSQL 15（`DATABASE_URL`）+ Redis 7（`REDIS_URL`）起；`npm run dev`（<http://localhost:3000>）。
- **MCP preview**：首次建 `.claude/launch.json`（`name=dev`、`runtimeExecutable=npm`、`runtimeArgs=["run","dev"]`、`port=3000`）→ `preview_start` → `preview_screenshot`/`preview_snapshot`/`preview_click`/`preview_fill`/`preview_console_logs`/`preview_network`。
- **越权测试**：按 §11.3 SEC-01~35 以不同角色登录构造请求断言 403/409。
- **数据**：`npm run db:reset` 重灌种子（`admin@company.com` / `admin123`，同持 system_admin + company_head 可演练全部）。
