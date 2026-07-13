# Workbit HTML 原型生成复盘

## 产出概况

- **页面数**：32 个 HTML（含 1 个存量对比页 + 1 个登录页 + 30 个导航页），覆盖 10 个一级模块、15 个子模块
- **共享层**：1 个 CSS 文件（`prototype.css`，~420 行，全量 design-spec 令牌 + 组件类）、1 个 JS 文件（`app.js`，~400 行，外壳注入 + 全交互逻辑）
- **弹窗数**：约 40 个（门禁弹窗、CRUD 弹窗、详情弹窗、配置弹窗）
- **交互链路**：登录→工作台、工作台→项目列表→项目看板→任务详情、新建项目→三级审批链→审批中心、任务全状态流转 9 态、日历拖拽改期、批量审批、数据下钻

---

## 使用的 Skill

| Skill                                     | 调用次数 | 作用                                                          |
| ----------------------------------------- | ---- | ----------------------------------------------------------- |
| `taste-skill`                             | 2 次  | 初始生成时的反 slop 纪律（配色锁、形状锁、em-dash 零容忍、真实内容）；后续扩展时继续沿用其视觉/交互护栏 |
| `superpowers:brainstorming`               | 隐式   | 每次重大功能扩展前自动调用，确保理解需求后再动手                                    |
| `superpowers:dispatching-parallel-agents` | 1 次  | 9 模块子功能补齐阶段，并行派 2 个 agent 从 PRD 抽结构化 FR 清单，控上下文             |
| `superpowers:using-superpowers`           | 会话初始 | 自动加载，提供 skill 索引与优先级规则                                      |

taste-skill 的评价：其核心价值不在落地页/作品集专属规则（hero 视口、eyebrow 配额、bento 单元数），而在**通用反 slop 纪律**（色彩一致性锁、形状一致性锁、无 AI 紫渐变、真实数据非 Jane Doe、em-dash 零容忍、reduced-motion 兜底）。这些在产品原型中同样有效，且能显著提升产出质感。但 skill 本身标注了 "NOT for dashboards / admin panels"，调用时需诚实声明范围偏移，并手动适配 dashboard 语境。

---

## 使用的插件 / MCP 工具

| 工具 | 用途 | 评价 |
|---|---|---|
| `mcp__playwright__browser_navigate` | 加载 HTML 文件验证渲染 | 核心验证手段，每次改动后必用 |
| `mcp__playwright__browser_take_screenshot` | 全页/视口截图保存 | 配合 Read 工具查看，快速确认视觉 |
| `mcp__playwright__browser_evaluate` | 调用 JS 检查 DOM 状态 | 弹窗叠加 bug 定位、顶栏布局诊断均依赖此 |
| `mcp__playwright__browser_console_messages` | 抓取 console error/warning | 发现 app.js 语法错误、CDN 加载失败等关键 bug |
| `mcp__playwright__browser_snapshot` | 获取页面无障碍快照 | 辅助调试，次要用 |
| `Grep`（内置） | 搜索文件内容 | 定位 em-dash、面包屑残留、文案一致性 |
| `Glob`（内置） | 批量列出文件 | 确认文件存在/缺失场景 |

Playwright MCP 是本轮最大的效率增益——不需要手动打开浏览器逐个页面检查，每次改动后 navigate + screenshot + evaluate 一条龙，错误发现率显著提升。

---

## 好的提示词总结

### 1. 初始生成（一次性高保真原型）

**原文**（保存在 `docs/prototype/prompt.md`）：

核心要素：
- 明确信源（PRD + design-spec）+ 严格依据 + 不脱离业务
- 明确产出形态（可点击交互，非静态翻页）
- 列出优先级页面和核心链路
- 给出交互要求清单（Tab/抽屉/弹窗/表单校验/状态流转/空态）
- 给出质量标准（信息层次、场景感、真实文案、去模板化）
- 给出"不要"清单（通用后台、AI 风、卡片堆砌）

这提示词的强项在于**同时给了 what（内容信源）和 how（质量标准）+ anti-what（禁项）**，模型能直接执行而不需反复对齐。

### 2. 子功能补齐（分模块扩展）

```
按以下顺序，依次补齐对应模块的子功能的原型页面（包含子功能、弹窗），
要有关联页面的之间的交互跳转和交互效果的体现。
1.组织架构 → 2.项目管理 → 3.审批中心 → 4.任务管理 →
5.设置 → 6.工作台 → 7.复盘统计 → 8.日历 → 9.操作日志。
```

关键：
- **顺序明确**（1-9），避免模型自行决定优先级
- **范围明确**（子功能页 + 弹窗 + 关联跳转）
- **交付节奏明确**（依次补齐，分批）
- 配合之前的"分模块补齐计划"文档，将大任务拆成可控批次

### 3. 小修复（精确定点改）

```
工作台（dashboard.html）/ 我的任务，点击「全部」--> 应该跳转至任务列表页面（tasks.html）。
不是跳转到任务详情页面（task-detail.html）
```

关键：
- **精确到文件名 + 目标文件**
- **指明当前错误行为 + 期望行为**
- 一句话就能定位和修改

### 4. 交互异常反馈（带操作路径）

```
组织架构（org.html）--> 点击「邀请用户」，应该只展示"邀请用户"弹窗，
但实际原型，目前是叠加展示了"新建部门"和"邀请用户"两个弹窗。
```

关键：
- **给出现象**（叠加两个弹窗）
- **给操作路径**（org.html → 点击邀请用户）
- 模型能据此反查 `openModal` 代码定位根因

---

## 提示词经验总结

| 模式 | 适用场景 | 要点 |
|---|---|---|
| 大 prompt + 信源引用 | 初始生成/大版本 | 给定权威文档路径（PRD + design-spec），禁止自由发挥；优先页面 + 核心链路清单 |
| 补充分模块 prompt | 扩展/迭代 | 按顺序列出所有要补的模块，每模块说明要新增什么类型（页/弹窗） |
| 精确文件 + 行为对比 | 修 bug/改行为 | 给出文件名、当前错误行为、期望行为 |
| 操作路径 + 现象 | 交互异常 | 从哪个页面 → 点击什么 → 预期 vs 实际 |

共性：**具体到文件名 + 行为描述 + 期望结果**，不依赖模型"领会意图"。

---

## 可优化之处

### 1. 架构层面

| 问题                                   | 影响                     | 建议                                                            |
| ------------------------------------ | ---------------------- | ------------------------------------------------------------- |
| 弹窗分散在各页面 HTML 内，复用靠手动复制              | 同样弹窗多份拷贝，改了项目看板忘了改个人看板 | 抽弹窗模板到 app.js 的 `MODAL_TEMPLATES` 对象，用 `injectModal(id)` 按需注入 |
| `prototype.css` 随迭代膨胀（~420 行）        | 部分图表样式内联 vs CSS 文件存两份  | 明确规则：所有组件样式进 prototype.css，页面特定样式 `<style>` 标注"仅此页"           |
| `app.js` 混合了 shell、状态机、表单、Toast、看板拖拽 | 文件持续增长，职责不清            | 按功能拆成 `shell.js` + `task-machine.js` + `ui.js`，降低单文件修改风险      |
| 数据是静态 HTML，无数据层                      | 同类变动需改多页               | 引入一个轻量 `data.js` 文件声明共享数据（人员、项目、任务），页面引用 `window.DATA`，减少不一致  |
| 页面间无 build 管道                        | 改 CSS/JS 后需手动确认所有页生效   | 加一个 `prototype-index.html` 汇总页列出所有页面链接，方便批量检查                 |

### 2. 工具使用层面

| 问题                                | 影响               | 建议                                                          |
| --------------------------------- | ---------------- | ----------------------------------------------------------- |
| `Edit` 对多行模板替换经常失败                | 每次失败需回退到 node 脚本 | 长字符串替换优先用 Bash + node 脚本（已验证 100% 成功率）；`Edit` 只用于 ≤5 行唯一字符串 |
| `Read` 工具返回 `[Unsupported Image]` | 无法在上下文中直接看截图     | 截图验证后配文字描述（"左上角 X 正常 / 右下角 Y 缺失"）                           |
| 顶栏 `buildCrumb` 函数一次改 3 件事        | 测试时要同时验证 3 个维度   | 一次 node 脚本只改 1 件结构事，改完验证再改下一件                               |

### 3. 流程层面

| 问题                               | 影响                | 建议                                                                               |
| -------------------------------- | ----------------- | -------------------------------------------------------------------------------- |
| 大改动后没有回归脚本                       | 每次新改完都需手动抽查 5-6 页 | 写一个 Bash/Node 脚本：遍历所有 HTML，用 Playwright 加载检查 shell 存在 + console 0 error + 关键元素存在 |
| 用户反馈依赖逐一描述                       | 沟通成本高             | 每次改动后截图 2-3 个代表性页面（顶栏 + 核心内容区），附在回复里                                             |
| 历史计划文件存于用户目录（`~/.claude/plans/`） | 项目关联弱             | 将计划文件同步到 `docs/reviews/plans/`                                                   |

### 4. 交互保真度

| 当前状态                    | 差距          | 建议                            |
| ----------------------- | ----------- | ----------------------------- |
| Toast 通知是全局 JS 函数       | 无动画收拢、无堆叠管理 | 加 Toast 队列（最多 3 条同时显示，旧的上移）   |
| 表单校验只有失焦触发              | 提交时重复提示不够明显 | 加 `shake` 动画 + 红色边框脉冲         |
| 看板拖拽改变排序但无 sortOrder 视觉 | 用户体验不完整     | 加拖拽预览阴影 + 目标列高亮 + 成功/失败 toast |
| 骨架屏 `.skel` 定义了但未使用     | 加载态缺失       | 在"我的任务"等异步区初始渲染骨架，1.5s 后替换    |

---

## 最终交付物

```
docs/prototype/
├── prototype.css              # 全量视觉令牌 + 组件类（唯一视觉信源）
├── app.js                     # 外壳注入 + 全交互逻辑
├── login.html                 # 登录页
├── dashboard.html             # 工作台（核心页）
├── projects.html              # 项目列表
├── project-board.html         # 项目看板（核心页，9 列状态机）
├── project-stats.html         # 项目统计
├── project-settings.html      # 项目设置（5 弹窗）
├── project-new.html           # 新建项目
├── projects-archived.html     # 归档项目
├── approval-result.html       # 立项追踪
├── approvals.html             # 审批中心（核心页，4 弹窗 + 批量审批）
├── task-detail.html           # 任务详情（核心页，状态流转 + 4 弹窗）
├── tasks.html                 # 任务列表
├── tasks-board.html           # 个人跨项目看板
├── task-new.html              # 新建任务
├── org.html                   # 组织架构
├── dept-detail.html           # 部门详情
├── user-detail.html           # 用户详情
├── roles.html                 # 角色权限矩阵
├── calendar.html              # 日历月视图
├── calendar-week.html         # 日历周视图
├── calendar-day.html          # 日历日视图
├── analytics.html             # 复盘统计总览
├── analytics-personal.html    # 个人效率
├── analytics-projects.html    # 项目统计列表
├── analytics-project-detail.html  # 单项目下钻
├── analytics-team.html        # 团队统计
├── analytics-report-weekly.html   # 周报
├── analytics-report-monthly.html  # 月报
├── notifications.html         # 通知
├── settings.html              # 设置总览
├── settings-product-lines.html    # 产品线管理
├── settings-files.html        # 文件管理
├── profile.html               # 个人资料 + 改密
├── logs.html                  # 操作日志
├── prompt.md                  # 初始生成提示词存档
└── ui-comparison-shadcn-vs-handwritten.html  # 存量对比页
```

---

## 关键 Bug 与修复速记

| Bug | 根因 | 修复 |
|---|---|---|
| 所有新页无侧边栏 | `app.js` 的 `PAGE_TO_NAV` 对象 key 含 `-` 未加引号，JS 解析失败 | node 脚本给所有 key 加双引号 |
| 弹窗叠加显示多个 | `openModal` 误触 `previousElementSibling` | 移除该逻辑，只给目标 modal + `#overlay` 加 `.open` |
| 面包屑重复（page-head 内 + topbar） | 19 个页面各有自己的 breadcrumb div | node 脚本批量移除 `<div class="flex center gap-2 t-sm t-ter mb-2">` |
| 工作台「新建任务」跳项目看板 | href 写错 | 改为 `task-new.html` |
| 「全部」跳任务详情 | href 写错 | 改为 `tasks.html` |
