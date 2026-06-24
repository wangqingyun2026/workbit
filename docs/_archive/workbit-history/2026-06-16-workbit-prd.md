# PRD: Workbit 内部项目与任务管理系统

> **文档版本**: v3.0 | **状态**: 草稿 | **作者**: 王青云
> **创建日期**: 2026-06-16 | **输入**: 基于 AI-PRD 方法论全面重写，替代 v2.0

---

## 编号约定（贯穿全文的主线）

一套三级 ID，让「范围 → 导图 → FR → 追溯矩阵」五处可互相锁定：

| 层级 | 含义 | 编号格式 | 出现位置 |
| --- | --- | --- | --- |
| L1 模块 | 功能域 | `AUTH` / `ORG` / `PROJ` / `TASK` / `DASH` / `CAL` / `ANALYTICS` / `NOTI` / `SYS` | 架构图、功能导图根节点 |
| L2 特性 | 可审核/可排优先级的功能点 | `F-<模块>-NN` | §1 范围表、§1 优先级表、功能导图中间层 |
| L3 需求 | 可实现/可测试的最小条目 | `FR-<模块>-NNN` | §7 功能需求、AC、§11 追溯矩阵 |

**铁律**：业务规则写在功能模块（人审）；技术契约（数据模型 §6 / 枚举 / API §4 / 设计令牌 §5）抽到独立章节集中维护、被 ID 引用，**功能描述里只引用、绝不重复粘贴定义**——重复即未来 drift 的根源。三级 ID 只增不重排。

---

## 0. 文档元信息与审核导读

| 项 | 内容 |
| --- | --- |
| 文档版本 | v3.0 |
| 状态 | 草稿 |
| 作者 | 王青云 |
| 评审人 | 待指定 |
| 最后更新 | 2026-06-16 |

**变更记录**

| 版本 | 日期 | 变更摘要 | 作者 |
| --- | --- | --- | --- |
| v1.0 | 2026-06-15 | 基线 PRD（合并多文档） | 王青云 |
| v2.0 | 2026-06-16 | 按 AI-PRD 模板重写：三级 ID、契约层分离、RICE 论证、FR+UI/UX+DoD | 王青云 |
| v3.0 | 2026-06-16 | 全面重写：补 §7.0 Story Map、§2.3 页面-FR 映射、§2.4 核心业务流程、§4.7 AI 护栏；全 FR 补齐 Mental Model + Failure Mode Tree + Gherkin AC + 字段属性表；P2 FR 从表格升级为完整模板 | 王青云 |

**审核导读**（各章预计时长）
- 重点审：§1 优先级排定口径与里程碑、§4 全局规则（权限+实现约束+AI 护栏）、§7 中标 ⭐ 的业务规则、§8 状态机迁移表、§11.3 越权矩阵 🔒
- 预计：§1 约 10min / §4 约 15min / §7 约 45min / §8 约 10min / 其余浏览

**Open Questions（未决问题，审核优先确认）**

| # | 关联 ID | 问题 | 当前默认假设 | 待谁决策 |
| --- | --- | --- | --- | --- |
| Q1 | F-TASK-02 | ~~是否引入 pending_approval~~ → **已引入**（第 8 状态）：非 owner 创建/指派任务 → `pending_approval` → 项目负责人(owner)审核通过 → `unplanned`；驳回 → `cancelled`。owner 创建/指派免审 | 已决（v1.0 引入，见 §6.4 / §8.2 / FR-TASK-021） | 产品 |
| Q2 | F-NOTI-01 | 截止日期提醒（deadline_reminder）触发机制 | v1.0 仅状态流转触发通知；定时扫描待 v1.1 引入 | 技术 |
| Q3 | F-NOTI-02 | 是否在 v1.0 引入实时推送（SSE/WS） | 当前轮询满足基本时效，v1.2 评估 | 产品 + 技术 |
| Q4 | NFR | 自动化测试框架选型与覆盖范围 | Vitest + 关键路径（状态机/org-scope/权限）优先 | 技术 |
| Q5 | F-TASK-01 | 任务创建/编辑前端表单是否 v1.0 最高优 | 是——核心流程不可仅依赖 API 调用 | 产品 |
| Q6 | F-AUTH-01 | 密码错误锁定机制是否 v1.0 引入 | 暂不引入，v1.1 评估 | 产品 |
| Q7 | NFR | PWA 离线可用与移动安装是否 v1.0 交付 | v1.0 仅 manifest.json 占位，完整 SW 待 v1.1 | 产品 |
| Q8 | F-PROJ | 项目审核是否引入多级审核（直属 leader 初审 + owner 终审） | v1.0 单级审核，reviewer = 项目负责人（owner 终审）；多级审核留 v1.x | 产品 |

---

## 1. 产品概述

### 1.1 定位与价值

**一句话定位**：Workbit 是在 AI 主力执行、人类承担责任的协作范式下，让「目标拆解—任务指派—执行追踪—审核问责」全链路从"天级"缩短到"分钟级"的团队协作基础设施。

**目标用户**：公司内部全员（系统管理员、部门负责人、组长、项目负责人、普通成员）。

**核心价值**：

1. **目标秒级对齐**：管理层定方向 → 系统 AI 拆为任务池 → 全员按数据权限自动可见，不再靠开会和飞书消息层层传递。
2. **需求变更不散架**：上游需求变了 → 受影响任务自动标记/高亮 → 相关人即时收到站内+飞书通知 → 优先级即时重排。不让"改了但没人知道"成为常态。
3. **一人一驾驶舱**：每个角色登入即见「今日该干什么」——系统按优先级、截止日、上游变更影响程度自动排序。管理者看全局负载和阻塞点，执行者看个人焦点，互不干扰。
4. **关键决策点强制人类留痕**：提交审核必填工时、审核驳回必写意见、任务取消必写原因——AI 可以干 80% 的执行，但所有不可逆决策必须人类确认且可追溯。出了事找得到人，功劳也归得到人。
5. **复盘不用写报告**：所有任务流转、工时、审核、变更断点全结构化记录。周报月报自动生成，个人/项目/团队三维数据实时可查。

**为什么 OA 和飞书已有任务功能，还要做 Workbit**：

OA 和飞书的任务管理是**静态任务卡片**——适合「创建→指派→完成」的简单线性流程。但当 AI 大量参与执行、需求频繁变更、组织层级复杂时，三个刚性需求它们无法满足：

- **组织架构驱动的数据权限**：部门负责人自动看到下属所有人的任务和 AI 产出，平级不可见——通用工具没有组织树的概念。
- **需求变更的全链路溯源**：飞书任务改了没人知道，Workbit 的关联链路让受影响任务自动高亮 + 通知到人。
- **强制留痕的质量门禁**：通用工具只需"标记完成"，Workbit 要求提交必填工时、驳回必写意见、取消必写原因——保证人和 AI 的产出都有审计闭环。

### 1.2 目标用户

| 角色 | 典型身份 | 核心诉求 | 使用频次 |
| --- | --- | --- | --- |
| system_admin 系统管理员 | IT/运维负责人 | 产品运维：权限分配、组织架构维护、数据审计 | 每周 |
| dept_leader 部门负责人 | 部门经理/总监 | 掌握部门负载与产出、审核关键任务、跨组资源调配 | 每日 |
| project_owner 项目负责人 | PM/技术负责人 | 项目进度透明、资源调配、质量门禁、交付节奏 | 每日 |
| team_leader 组长 | 小组长/Tech Lead | 组内任务分派、审核组员产出、负载均衡 | 每日 |
| member 普通成员 | 一线员工/开发/设计 | 知道「今天该干什么」、提交产出、不被消息淹没 | 每日 |

> 角色定义与权限细则见 §3 名词与角色定义、§4.1 权限模型。

### 1.3 本期范围 In-Scope / Out-of-Scope

> **范围口径（务必先读）**：In-Scope = v1.0 MVP 本期实现的 **9 个 P0 特性**，与 §10.2 MVP 清单**严格一致**。§7 中非 In-Scope 的 FR 为**前置规划编写**（greenfield 一次写全规划期需求），**本期不实现**，按 §10 版本排期落地。§4.7 R1/R3 护栏以本表 In-Scope + 下方版本映射为准——AI 仅实现 In-Scope 的 FR。

**In-Scope（v1.0 MVP，本期实现）**

| 特性编号 | 特性 | 优先级 | 覆盖 FR | 说明 |
| --- | --- | --- | --- | --- |
| F-AUTH-01 | 认证与会话 | P0 | FR-AUTH-001~004 | 邮箱密码登录、JWT 7 天、获取当前用户、修改密码 |
| F-ORG-01 | 部门树管理 | P0 | FR-ORG-001~005 | 物化路径多层级 CRUD、部门树组件 |
| F-ORG-02 | 用户管理 | P0 | FR-ORG-006~010 | CRUD、软删除、角色分配、部门调动 |
| F-ORG-03 | 角色权限管理 | P0 | FR-ORG-011~013 | RBAC 22 权限码 × 5 角色、Redis 缓存 |
| F-PROJ-01 | 项目 CRUD | P0 | FR-PROJ-001~006 | 创建/编辑/详情/归档/恢复、产品线关联 |
| F-PROJ-02 | 项目成员管理 | P0 | FR-PROJ-007~010 | 添加/移除/角色变更、owner 跨部门邀请 |
| F-PROJ-04 | 项目创建审批 | P0 | FR-PROJ-013 | member 创建需直属 leader 审批；leader 直接创建并通知 owner |
| F-PROJ-05 | 项目负责人管理 | P0 | FR-PROJ-014 | 唯一 owner、创建时指定 / 后置变更、权限随角色转移 |
| F-TASK-01 | 任务 CRUD | P0 | FR-TASK-001~005 | 创建/编辑/删除/详情、子任务 2 层 |
| F-TASK-02 | 状态机流转 + 审核门禁（8 态） | P0 | FR-TASK-006~014 | assign/claim/start/submit/approve/reject/restart/cancel/reassign |
| F-TASK-06 | 任务审核（创建/指派审批） | P0 | FR-TASK-021 | 非 owner 创建/指派 → pending_approval → owner 审核 |
| F-TASK-07 | 任务多项目关联 | P0 | FR-TASK-024 | 主项目 + 关联项目（后置可改） |
| F-TASK-08 | 任务标签 | P0 | FR-TASK-025 | 项目内标签，任务分组 |
| F-TASK-09 | 指派冲突检测 | P0 | FR-TASK-022 | 时间冲突 / 工作量饱和风险提示 |
| F-TASK-10 | 任务进度更新 | P0 | FR-TASK-023 | 责任人实时记工时 / 事项 |
| F-DASH-01 | 工作台 Dashboard | P0 | FR-DASH-001~003 | 概览统计、我的任务、审核队列 |

> 审核门禁的审核人由 §4.2 `resolveReviewer` 按部门树回溯解析；项目级审核人覆盖（F-PROJ-03）属 v1.1，MVP 不依赖。

**后续版本（本期不实现，FR 已前置编写；本表为非 MVP 特性的完整版本映射，§10.3 列其中重点项）**

| 特性编号 | 特性 | 目标版本 |
| --- | --- | :-: |
| F-PROJ-03 | 审核人配置（项目级覆盖） | v1.1 |
| F-PROJ-06 | 项目健康度（进度 / 资源负载 / 逾期风险） | v1.1 |
| F-TASK-03 | 看板拖拽 | v1.1 |
| F-TASK-04 | 审核记录查看 | v1.1 |
| F-CAL-01 | 日历月视图（多维着色/周视图增强→v1.2） | v1.1 |
| F-NOTI-01 | 站内通知 | v1.1 |
| F-NOTI-02 | 飞书推送 | v1.1 |
| F-NOTI-03 | 通知偏好 | v1.1 |
| F-SYS-01 | 产品线管理 UI | v1.1 |
| F-SYS-06 | 个人资料 | v1.1 |
| F-TASK-05 | 协作人管理 | v1.2 |
| F-ANALYTICS-01~05 | 个人/项目/团队统计 + 报表 + 导出 | v1.2 |
| F-SYS-02 | 系统配置 | v1.2 |
| F-SYS-03 | 操作日志查看 UI | v1.2 |
| F-SYS-04 | 文件附件 | v1.2 |
| F-SYS-05 | 全局搜索 | v2.0 |

> 注：操作日志在 MVP 已落库（§4.5 审计哈希链），F-SYS-03 仅指**查看 UI** 延后；产品线在 MVP 由 seed 预置、项目创建仍可关联，F-SYS-01 仅指**管理 UI** 延后。

**明确不做**
- **待 §0 OQ 决策**：员工自建任务审批流（pending_approval 第 8 状态，Q1）/ 实时推送 WebSocket·SSE（Q3，本期轮询）/ 密码错误锁定（Q6，v1.1 倾向引入）
- **永不规划**：移动端原生 App / 微信小程序 / 第三方 SSO（OAuth·OIDC）/ 子任务多层嵌套（>2 层）/ 多 assignee / 邮件通知渠道 / 富文本任务描述 / Excel 导出 / 外部成员自助注册
- **v2.0 新功能（见 §10.3，非本期）**：飞书 SSO / 任务依赖关系（FS·FF·SS·SF）/ 甘特图视图 / AI 辅助任务拆解

### 1.4 优先级总览（RICE 评分）

**评分口径 rubric**

| 维度 | 含义 | 取值口径 |
| --- | --- | --- |
| Reach 覆盖 | 角色广度 × 频次 | 5=全员每日 / 4=多角色每日 / 3=多角色每周 / 2=部分每周 / 1=偶尔 |
| Impact 影响力 | 对核心目标的贡献 | 3=极高(核心闭环) / 2=高 / 1=中 / 0.5=低 / 0.25=微 |
| Confidence 信心度 | 需求明确与验证程度 | 1.0=明确 / 0.8=较明确 / 0.5=有假设 |
| Effort 投入 | 前后端总量（人-周） | 实际估算 |

**RICE = (Reach × Impact × Confidence) / Effort**　｜　阈值：≥3→P0 候选 · 1.5~3→P1 · <1.5→P2　｜　MoSCoW：P0=Must / P1=Should / P2=Could / 不做=Won't

**调节因子**

| 标记 | 规则 |
| --- | --- |
| 🔗 依赖前置 | 被多个 P0 依赖的基础设施 → 置顶 P0 |
| 🔒 安全底线 | 涉越权/数据安全 → 一票置顶 P0 |
| ❓ 信心度低 | Conf=0.5 → 进 §0 Open Questions |

**评分表**

| 特性编号 | 特性 | Reach | Impact | Conf | Effort | RICE | 调节 | 优先级 | 一句话理由 |
| --- | --- | :-: | :-: | :-: | :-: | :-: | --- | :-: | --- |
| F-AUTH-01 | 认证与会话 | 5 | 3 | 1.0 | 2 | 7.5 | 🔗🔒 | P0 | 所有功能的入口 + JWT 安全底线 |
| F-ORG-01 | 部门树管理 | 2 | 3 | 1.0 | 3 | 2.0 | 🔗 | P0 | 数据权限的根，org-scope 全部依赖 |
| F-ORG-02 | 用户管理 | 2 | 3 | 1.0 | 2 | 3.0 | 🔗 | P0 | 任务 assignee/reviewer 的基础数据 |
| F-ORG-03 | 角色权限管理 | 1 | 3 | 1.0 | 2 | 1.5 | 🔗🔒 | P0 | RBAC 门禁基础 + 越权底线 |
| F-PROJ-01 | 项目 CRUD | 5 | 3 | 1.0 | 3 | 5.0 | 🔗 | P0 | 任务依附于项目，无项目无任务 |
| F-PROJ-02 | 项目成员管理 | 3 | 2 | 1.0 | 1 | 6.0 | — | P0 | 项目权限控制入口 |
| F-PROJ-03 | 审核人配置 | 2 | 2 | 1.0 | 1 | 4.0 | — | P1 | 项目级审核人覆盖，可降级到组织回溯 |
| F-PROJ-04 | 项目创建审批 | 5 | 2 | 1.0 | 2 | 5.0 | 🔒 | P0 | member 创建可控，防项目泛滥 |
| F-PROJ-05 | 项目负责人管理 | 4 | 2 | 1.0 | 1 | 8.0 | — | P0 | 唯一 owner，权责清晰、可转移 |
| F-PROJ-06 | 项目健康度 | 3 | 2 | 0.8 | 2 | 2.4 | — | P1 | 进度 / 资源 / 逾期可视化 |
| F-TASK-01 | 任务 CRUD | 5 | 3 | 1.0 | 4 | 3.75 | 🔗 | P0 | 核心业务实体，一切流转的载体 |
| F-TASK-02 | 状态机流转（8 态） | 5 | 3 | 1.0 | 5 | 3.0 | 🔒 | P0 | 核心闭环 + 越权高风险 |
| F-TASK-06 | 任务审核 | 5 | 2 | 1.0 | 2 | 5.0 | 🔒 | P0 | owner 审核闭环，防越权创建/指派 |
| F-TASK-07 | 多项目关联 | 3 | 2 | 1.0 | 2 | 3.0 | — | P0 | 跨项目协作 |
| F-TASK-08 | 任务标签 | 4 | 1 | 1.0 | 1 | 4.0 | — | P0 | 分组灵活 |
| F-TASK-09 | 指派冲突检测 | 4 | 2 | 1.0 | 2 | 4.0 | — | P0 | 资源风险预警 |
| F-TASK-10 | 进度更新 | 5 | 2 | 1.0 | 2 | 5.0 | — | P0 | 工时实时记录 |
| F-TASK-03 | 看板拖拽 | 5 | 2 | 1.0 | 3 | 3.33 | — | P1 | 高频操作但非闭环必需 |
| F-TASK-04 | 审核记录 | 3 | 2 | 1.0 | 1 | 6.0 | — | P1 | 审核门禁的审计链 |
| F-TASK-05 | 协作人管理 | 2 | 1 | 1.0 | 1 | 2.0 | — | P2 | 辅助协作，非核心闭环 |
| F-DASH-01 | 工作台 | 5 | 3 | 1.0 | 3 | 5.0 | 🔗 | P0 | 登录后首页，核心体验 |
| F-CAL-01 | 日历月视图 | 3 | 1 | 0.8 | 2 | 1.2 | — | P1 | 时间维度管理 |
| F-ANALYTICS-01 | 个人效率分析 | 3 | 2 | 1.0 | 2 | 3.0 | — | P1 | 个人效能感知 |
| F-ANALYTICS-02 | 项目统计 | 3 | 2 | 1.0 | 2 | 3.0 | — | P1 | 项目健康度仪表 |
| F-ANALYTICS-03 | 团队统计 | 2 | 2 | 1.0 | 2 | 2.0 | — | P1 | 管理者视角负载 |
| F-ANALYTICS-04 | 周报/月报 | 3 | 1 | 0.8 | 3 | 0.8 | — | P2 | 自动化报表 |
| F-ANALYTICS-05 | 数据导出 | 2 | 1 | 1.0 | 2 | 1.0 | — | P2 | 外部消费 |
| F-NOTI-01 | 站内通知 | 5 | 2 | 1.0 | 2 | 5.0 | — | P1 | 协作闭环 |
| F-NOTI-02 | 飞书推送 | 4 | 2 | 0.8 | 2 | 3.2 | — | P1 | 双通道送达保障 |
| F-NOTI-03 | 通知偏好 | 3 | 1 | 1.0 | 1 | 3.0 | — | P2 | 用户体验 |
| F-SYS-01 | 产品线管理 | 2 | 1 | 1.0 | 1 | 2.0 | — | P2 | 项目分类标签 |
| F-SYS-02 | 系统配置 | 1 | 1 | 1.0 | 1 | 1.0 | — | P2 | 全局参数 |
| F-SYS-03 | 操作日志 | 1 | 1 | 1.0 | 2 | 0.5 | 🔒 | P2 | 审计合规底线 |
| F-SYS-04 | 文件附件 | 2 | 1 | 1.0 | 2 | 1.0 | — | P2 | 辅助功能 |
| F-SYS-05 | 全局搜索 | 3 | 1 | 1.0 | 2 | 1.5 | — | P2 | 效率提升 |
| F-SYS-06 | 个人资料 | 4 | 1 | 1.0 | 1 | 4.0 | — | P2 | 基本功能 |

### 1.5 实现顺序与里程碑

**依赖拓扑**（先地基后业务）

```mermaid
graph LR
  D[数据模型 §6] --> A[鉴权 NextAuth F-AUTH-01]
  A --> P[权限 RBAC F-ORG-03]
  A --> S[org-scope §4.2]
  D --> S
  S --> ORG[F-ORG-01/02 部门+用户]
  P --> ORG
  ORG --> PROJ[F-PROJ-01/02 项目]
  PROJ --> TASK_CORE[F-TASK-01/02 任务核心]
  TASK_CORE --> DASH[F-DASH-01 工作台]
  TASK_CORE --> BOARD[F-TASK-03 看板]
  TASK_CORE --> NOTI[F-NOTI-01/02 通知]
  TASK_CORE --> ANALYTICS[F-ANALYTICS-01~03 统计]
```

**分阶段交付**

| 阶段 | 交付特性 | 出口标准 |
| --- | --- | --- |
| M1 地基 | 数据模型 + F-AUTH-01 + F-ORG-01~03 + org-scope | 迁移可跑、登录可用、scope 单测过、权限门禁生效 |
| M2 核心闭环 | F-PROJ-01/02 + F-TASK-01/02 + F-DASH-01 | 任务全状态流转可演示、审核门禁可演示、工作台数据聚合正确 |
| M3 交互增强 | F-TASK-03/04 + F-PROJ-03 + F-NOTI-01/02 + F-CAL-01 | 看板拖拽可用、通知双通道送达、日历可浏览 |
| M4 数据与审计 | F-ANALYTICS-01~03 + F-SYS-03/04 | 统计仪表盘可用、日志可查询、文件上传下载可用 |
| M5 辅助功能 | F-ANALYTICS-04/05 + F-NOTI-03 + F-SYS-01/02/05/06 + F-TASK-05 | 全功能就绪 |

### 1.6 成功指标与埋点

| 特性编号 | 成功指标（可度量） | 埋点位置 | 验证时点 |
| --- | --- | --- | --- |
| F-TASK-02 | 任务状态流转合法率 = 100%（非法转换全被 409 拦截） | 状态流转 API 响应码 | 持续监控 |
| F-TASK-02 | 审核门禁必填率 = 100%（submit 带工时、reject 带意见、cancel 带原因） | API 校验层 | 持续监控 |
| F-ORG-03 | 数据隔离零越权（org-scope 覆盖所有列表查询） | 越权测试用例 §11.3 | 上线前 |
| F-DASH-01 | WAU 占目标用户 80%+ | 登录埋点 | 上线后 30 天 |
| F-TASK-03 | 看板拖拽周活率 > 60% | 拖拽事件 | 上线后 1 月 |
| F-ANALYTICS-01 | 复盘统计周访问 ≥ 1 次（leader+） | 页面访问 | 上线后 1 月 |
| F-NOTI-02 | 飞书通知送达率 ≥ 99% | Webhook 调用计数 | 持续监控 |
| F-PROJ-04 | 项目审批平均时长 < 24h（member 创建） | 审批 API 时间戳 | 上线后 1 月 |
| F-TASK-06 | pending_approval 任务审核滞留率 < 5% | 任务状态停留时长统计 | 持续监控 |
| F-TASK-09 | 指派冲突预警命中率 > 70% | 指派 API 风险标记 vs 实际超期 | 上线后 1 月 |
| F-TASK-10 | 进度更新周活率 > 50%（assignee） | 进度 API 调用计数 | 上线后 1 月 |

---

## 2. 产品全景

### 2.1 产品架构图

> 产品视角的四层架构：**谁在用（角色）→ 用什么（业务模块）→ 靠什么支撑（产品能力）→ 与谁协作（生态）**。不展示技术栈，聚焦产品形态与能力边界。

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'"Microsoft YaHei","PingFang SC",sans-serif','fontSize':'14px','primaryColor':'#1e293b','primaryTextColor':'#f1f5f9','primaryBorderColor':'#6366f1','lineColor':'#8b5cf6','clusterBkg':'#0f1117','clusterBorder':'#334155','edgeLabelBackground':'#1a1d26'},'flowchart':{'nodeSpacing':30,'rankSpacing':50}}}%%
flowchart TB
    %% ===== ① 接入层：谁在用 Workbit =====
    subgraph Access["接入层 · 用户角色"]
        direction LR
        A1["系统管理员<br/>运维治理"] ~~~ A2["部门负责人<br/>管部门"] ~~~ A3["项目负责人<br/>管项目"] ~~~ A4["组长<br/>管小组"] ~~~ A5["普通成员<br/>做任务"]
    end

    %% ===== ② 核心业务模块：用什么 =====
    subgraph Product["核心业务模块 · 产品功能"]
        direction LR
        P1["认证与会话"] ~~~ P2["组织架构"] ~~~ P3["项目管理"] ~~~ P4["任务管理<br/>（核心）"] ~~~ P5["工作台"] ~~~ P6["日历视图"] ~~~ P7["复盘统计"]
    end

    %% ===== ③ 产品支撑能力：靠什么运转 =====
    subgraph Engine["产品支撑能力"]
        direction LR
        E1["三层权限体系<br/>功能 × 项目 × 数据"] ~~~ E2["任务流程引擎<br/>7 状态机 + 审核门禁"] ~~~ E3["通知中心<br/>站内 + 飞书"] ~~~ E4["审计留痕<br/>操作日志哈希链"]
    end

    %% ===== ④ 协作生态：沉淀与外联 =====
    subgraph Eco["协作生态"]
        direction LR
        M1["飞书消息推送"] ~~~ M2["数据沉淀<br/>项目 / 任务 / 日志"]
    end

    Access --> Product
    Product --> Engine
    Engine --> Eco
```

> 跨层输出关系（图内省略，以保持各层节点在同一水平线上对齐）：**通知中心 → 飞书消息推送**、**审计留痕 → 数据沉淀（项目/任务/日志）**。

### 2.2 功能导图（叶子节点挂 FR-ID）

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'"Microsoft YaHei","PingFang SC",sans-serif','fontSize':'13px','primaryColor':'#1a1d26','primaryTextColor':'#f1f5f9','primaryBorderColor':'#6366f1','lineColor':'#64748b','clusterBkg':'#0f1117','clusterBorder':'#334155'},'flowchart':{'curve':'basis'}}}%%
graph LR
    W(["Workbit<br/>项目与任务管理"])

    %% ===== AUTH 认证与会话 =====
    W --> MAUTH["AUTH · 认证与会话"]
    MAUTH --> Fah1["F-AUTH-01 认证会话"]
    Fah1 --> au001["FR-AUTH-001 邮箱密码登录"]
    Fah1 --> au002["FR-AUTH-002 获取当前用户信息"]
    Fah1 --> au003["FR-AUTH-003 修改密码"]
    Fah1 --> au004["FR-AUTH-004 登出"]

    %% ===== ORG 组织架构 =====
    W --> MORG["ORG · 组织架构"]
    MORG --> Fog1["F-ORG-01 部门树管理"]
    Fog1 --> og001["FR-ORG-001 部门列表与树"]
    Fog1 --> og002["FR-ORG-002 创建部门"]
    Fog1 --> og003["FR-ORG-003 部门详情"]
    Fog1 --> og004["FR-ORG-004 编辑部门"]
    Fog1 --> og005["FR-ORG-005 删除部门"]
    MORG --> Fog2["F-ORG-02 用户管理"]
    Fog2 --> og006["FR-ORG-006 用户列表"]
    Fog2 --> og007["FR-ORG-007 创建用户"]
    Fog2 --> og008["FR-ORG-008 用户详情"]
    Fog2 --> og009["FR-ORG-009 编辑用户信息与角色"]
    Fog2 --> og010["FR-ORG-010 停用用户"]
    MORG --> Fog3["F-ORG-03 角色权限管理"]
    Fog3 --> og011["FR-ORG-011 角色列表"]
    Fog3 --> og012["FR-ORG-012 角色权限配置"]
    Fog3 --> og013["FR-ORG-013 权限项列表"]

    %% ===== PROJ 项目管理 =====
    W --> MPJ["PROJ · 项目管理"]
    MPJ --> Fpj1["F-PROJ-01 项目 CRUD"]
    Fpj1 --> pj001["FR-PROJ-001 项目列表"]
    Fpj1 --> pj002["FR-PROJ-002 创建项目"]
    Fpj1 --> pj003["FR-PROJ-003 项目详情"]
    Fpj1 --> pj004["FR-PROJ-004 编辑项目"]
    Fpj1 --> pj005["FR-PROJ-005 归档项目"]
    Fpj1 --> pj006["FR-PROJ-006 恢复归档项目"]
    MPJ --> Fpj2["F-PROJ-02 项目成员管理"]
    Fpj2 --> pj007["FR-PROJ-007 成员列表"]
    Fpj2 --> pj008["FR-PROJ-008 添加成员"]
    Fpj2 --> pj009["FR-PROJ-009 修改成员角色"]
    Fpj2 --> pj010["FR-PROJ-010 移除成员"]
    MPJ --> Fpj3["F-PROJ-03 审核人配置"]
    Fpj3 --> pj011["FR-PROJ-011 审核人配置列表"]
    Fpj3 --> pj012["FR-PROJ-012 替换审核人配置"]
    MPJ --> Fpj4["F-PROJ-04 项目创建审批"]
    Fpj4 --> pj013["FR-PROJ-013 项目创建审批"]
    MPJ --> Fpj5["F-PROJ-05 项目负责人管理"]
    Fpj5 --> pj014["FR-PROJ-014 项目负责人变更"]
    MPJ --> Fpj6["F-PROJ-06 项目健康度"]
    Fpj6 --> pj015["FR-PROJ-015 项目健康度"]

    %% ===== TASK 任务管理（核心） =====
    W --> MTK["TASK · 任务管理（核心）"]
    MTK --> Ftk1["F-TASK-01 任务 CRUD"]
    Ftk1 --> tk001["FR-TASK-001 任务列表"]
    Ftk1 --> tk002["FR-TASK-002 创建任务"]
    Ftk1 --> tk003["FR-TASK-003 任务详情"]
    Ftk1 --> tk004["FR-TASK-004 编辑任务"]
    Ftk1 --> tk005["FR-TASK-005 删除任务"]
    Ftk1 --> tk016["FR-TASK-016 子任务管理"]
    MTK --> Ftk2["F-TASK-02 7 状态机流转 ⭐"]
    Ftk2 --> tk006["FR-TASK-006 分配 assign"]
    Ftk2 --> tk007["FR-TASK-007 认领 claim"]
    Ftk2 --> tk008["FR-TASK-008 执行 start"]
    Ftk2 --> tk009["FR-TASK-009 提交 submit"]
    Ftk2 --> tk010["FR-TASK-010 通过 approve"]
    Ftk2 --> tk011["FR-TASK-011 驳回 reject"]
    Ftk2 --> tk012["FR-TASK-012 重启 restart"]
    Ftk2 --> tk013["FR-TASK-013 取消 cancel"]
    Ftk2 --> tk014["FR-TASK-014 重分配 reassign"]
    MTK --> Ftk3["F-TASK-03 看板拖拽"]
    Ftk3 --> tk015["FR-TASK-015 看板拖拽"]
    MTK --> Ftk4["F-TASK-04 审核记录"]
    Ftk4 --> tk017["FR-TASK-017 审核历史列表"]
    Ftk4 --> tk018["FR-TASK-018 审核记录自动创建"]
    MTK --> Ftk5["F-TASK-05 协作人管理"]
    Ftk5 --> tk019["FR-TASK-019 添加协作人"]
    Ftk5 --> tk020["FR-TASK-020 移除协作人"]
    MTK --> Ftk6["F-TASK-06 任务审核"]
    Ftk6 --> tk021["FR-TASK-021 任务审核"]
    MTK --> Ftk7["F-TASK-07 多项目关联"]
    Ftk7 --> tk024["FR-TASK-024 关联项目"]
    MTK --> Ftk8["F-TASK-08 任务标签"]
    Ftk8 --> tk025["FR-TASK-025 任务标签"]
    MTK --> Ftk9["F-TASK-09 指派冲突检测"]
    Ftk9 --> tk022["FR-TASK-022 指派冲突检测"]
    MTK --> Ftk10["F-TASK-10 进度更新"]
    Ftk10 --> tk023["FR-TASK-023 进度更新"]

    %% ===== DASH 工作台 =====
    W --> MDH["DASH · 工作台"]
    MDH --> Fdh1["F-DASH-01 Dashboard"]
    Fdh1 --> dh001["FR-DASH-001 工作台概览"]
    Fdh1 --> dh002["FR-DASH-002 我的任务"]
    Fdh1 --> dh003["FR-DASH-003 待我审核队列"]

    %% ===== CAL 日历 =====
    W --> MCL["CAL · 日历"]
    MCL --> Fcl1["F-CAL-01 日历视图"]
    Fcl1 --> cl001["FR-CAL-001 日历月视图"]

    %% ===== ANALYTICS 复盘统计 =====
    W --> MAN["ANALYTICS · 复盘统计"]
    MAN --> Fan1["F-ANALYTICS-01~03 统计分析"]
    Fan1 --> an001["FR-ANALYTICS-001 个人效率分析"]
    Fan1 --> an002["FR-ANALYTICS-002 项目统计分析"]
    Fan1 --> an003["FR-ANALYTICS-003 团队统计"]
    MAN --> Fan2["F-ANALYTICS-04~05 报表导出"]
    Fan2 --> an004["FR-ANALYTICS-004 周报"]
    Fan2 --> an005["FR-ANALYTICS-005 月报"]
    Fan2 --> an006["FR-ANALYTICS-006 数据导出"]

    %% ===== NOTI 通知 =====
    W --> MNT["NOTI · 通知"]
    MNT --> Fnt1["F-NOTI-01 站内通知"]
    Fnt1 --> nt001["FR-NOTI-001 通知列表"]
    Fnt1 --> nt002["FR-NOTI-002 标记已读"]
    Fnt1 --> nt003["FR-NOTI-003 全部已读"]
    Fnt1 --> nt004["FR-NOTI-004 未读计数"]
    MNT --> Fnt2["F-NOTI-02 飞书推送"]
    Fnt2 --> nt005["FR-NOTI-005 飞书推送"]
    MNT --> Fnt3["F-NOTI-03 通知偏好"]
    Fnt3 --> nt006["FR-NOTI-006 获取偏好"]
    Fnt3 --> nt007["FR-NOTI-007 更新偏好"]

    %% ===== SYS 系统设置 =====
    W --> MSY["SYS · 系统设置"]
    MSY --> Fsy1["F-SYS-01 产品线管理"]
    Fsy1 --> sy001["FR-SYS-001 产品线列表"]
    Fsy1 --> sy002["FR-SYS-002 创建产品线"]
    Fsy1 --> sy003["FR-SYS-003 编辑产品线"]
    Fsy1 --> sy004["FR-SYS-004 删除产品线"]
    MSY --> Fsy2["F-SYS-02 系统配置"]
    Fsy2 --> sy005["FR-SYS-005 系统配置列表"]
    Fsy2 --> sy006["FR-SYS-006 更新系统配置"]
    MSY --> Fsy3["F-SYS-03 操作日志"]
    Fsy3 --> sy007["FR-SYS-007 操作日志查询"]
    MSY --> Fsy4["F-SYS-04 文件附件"]
    Fsy4 --> sy008["FR-SYS-008 文件列表"]
    Fsy4 --> sy009["FR-SYS-009 上传文件"]
    Fsy4 --> sy010["FR-SYS-010 下载文件"]
    Fsy4 --> sy011["FR-SYS-011 删除文件"]
    MSY --> Fsy5["F-SYS-05 全局搜索"]
    Fsy5 --> sy012["FR-SYS-012 全局搜索"]
    MSY --> Fsy6["F-SYS-06 个人资料"]
    Fsy6 --> sy013["FR-SYS-013 获取个人资料"]
    Fsy6 --> sy014["FR-SYS-014 更新个人资料"]
```

### 2.3 页面-FR 映射索引

> 前端/AI 生成页面时的快速定位表。每条路由标注涉及的 FR，AI 按此表定位功能规格。

| 页面路由 | 页面名称 | 涉及 FR | 备注 |
| --- | --- | --- | --- |
| `/login` | 登录页 | FR-AUTH-001 | 居中卡片表单 |
| `/dashboard` | 工作台 | FR-DASH-001~003 | 权限驱动聚合，登录后默认页 |
| `/users` | 用户列表 | FR-ORG-006 | — |
| `/users/[id]` | 用户详情 | FR-ORG-008~009 | 信息+角色+项目 |
| `/departments` | 组织架构 | FR-ORG-001~005 | 部门树+用户列表 |
| `/roles` | 角色权限配置 | FR-ORG-011~013 | 仅 system_admin |
| `/projects` | 项目列表 | FR-PROJ-001~002 | 卡片网格 |
| `/projects/new` | 新建项目 | FR-PROJ-002 | 表单页 |
| `/projects/[id]` | 项目详情 | FR-PROJ-003~004, FR-PROJ-007~015 | Tab: 看板/统计/设置；含负责人变更(014)、健康度(015) |
| `/projects/approvals` | 待审批项目 | FR-PROJ-013 | dept_leader 审批队列（member 创建申请） |
| `/projects/[id]/board` | 项目看板 | FR-TASK-001, FR-TASK-015~016 | 8 列拖拽（含 pending_approval 列） |
| `/projects/[id]/tags` | 项目标签管理 | FR-TASK-025 | owner/manager 维护项目内标签 |
| `/tasks` | 全局任务列表 | FR-TASK-001~005 | 筛选+表格 |
| `/tasks/[id]` | 任务详情 | FR-TASK-003~004, FR-TASK-006~014, FR-TASK-017~025 | 信息区+操作栏；含审核(021)/进度(023)/关联项目(024)/标签(025) |
| `/calendar` | 日历月视图 | FR-CAL-001 | CSS Grid 7 列 |
| `/analytics/personal` | 个人效率 | FR-ANALYTICS-001 | 统计图表 |
| `/analytics/projects` | 项目统计 | FR-ANALYTICS-002 | 统计图表 |
| `/analytics/team` | 团队统计 | FR-ANALYTICS-003 | leader+ 可见 |
| `/analytics/reports` | 周报/月报 | FR-ANALYTICS-004~005 | 自动生成 |
| `/notifications` | 通知列表 | FR-NOTI-001~004 | 筛选+已读 |
| `/settings/product-lines` | 产品线管理 | FR-SYS-001~004 | CRUD |
| `/settings/configs` | 系统配置 | FR-SYS-005~006 | 仅 admin |
| `/settings/logs` | 操作日志 | FR-SYS-007 | 多维度筛选 |
| `/settings/files` | 文件管理 | FR-SYS-008~011 | 上传/下载 |
| `/search` | 全局搜索 | FR-SYS-012 | 跨实体 |
| `/profile` | 个人资料 | FR-SYS-013~014, FR-AUTH-003 | 密码修改 |

### 2.4 核心业务流程图

本节用三张图覆盖核心链路：① 端到端主链路（用户视角）② 项目管理业务流程 ③ 任务管理业务流程（7 状态机）。每节点挂 FR-ID，可跳转 §7 查看完整规则。

#### 2.4.1 端到端主链路

> 登录 → 工作台 → 执行任务 → 提交审核 → 审核决策 → 完成。

```mermaid
graph TD
  A["🔐 登录<br/>FR-AUTH-001"] --> B["📊 工作台<br/>FR-DASH-001"]
  B --> C{"我今天做什么？"}
  C -->|看任务| D["我的任务列表<br/>FR-TASK-001"]
  C -->|看项目| E["项目详情<br/>FR-PROJ-003"]
  C -->|审核| F["审核队列<br/>FR-DASH-003"]
  D --> G["认领/执行<br/>FR-TASK-007~008"]
  E --> H["创建任务<br/>FR-TASK-002"]
  H --> I["指派负责人<br/>FR-TASK-006"]
  I --> D
  G --> J["提交审核 + 登记工时<br/>FR-TASK-009"]
  J --> F
  F -->|通过| K["completed ✅<br/>FR-TASK-010"]
  F -->|驳回 + 写意见| L["rejected<br/>FR-TASK-011"]
  L -->|重启| G
```

#### 2.4.2 项目管理业务流程

> 项目全生命周期：创建 → 配置成员 / 审核人 → 运行（任务在此创建）→ 归档 / 恢复 / 完成。

```mermaid
graph TD
  L["📋 项目列表<br/>FR-PROJ-001"] --> C["➕ 创建项目<br/>FR-PROJ-002"]
  C --> RC{"创建人角色？"}
  RC -->|"管理人员 leader 级"| ACT["status=active<br/>直接立项"]
  RC -->|"普通成员 member"| PEN["status=pending_approval<br/>待审批 · FR-PROJ-013"]
  PEN --> AP{"直属 dept_leader 审批"}
  AP -->|通过| ACT
  AP -->|驳回| REJ["status=rejected<br/>通知创建人"]
  ACT --> N["📨 通知项目负责人<br/>FR-PROJ-002"]
  N --> D["📁 项目详情<br/>FR-PROJ-003"]
  D --> E["✏️ 编辑项目<br/>FR-PROJ-004"]
  D --> M["👥 配置成员 / 跨部门邀请<br/>FR-PROJ-007~010"]
  D --> RV["🎯 配置审核人（默认 owner 终审）<br/>FR-PROJ-011~012"]
  D --> OW["🔁 变更项目负责人（权限转移）<br/>FR-PROJ-014"]
  M --> RUN["🚀 项目运行中<br/>下属任务在此创建"]
  RV --> RUN
  OW --> RUN
  RUN --> G{"归档？"}
  G -->|否，继续运行| RUN
  G -->|是| AR["📦 归档项目<br/>FR-PROJ-005"]
  AR --> RS["♻️ 恢复归档<br/>FR-PROJ-006"]
  RS --> RUN
  RUN -->|全部任务完成| DONE(["✅ 项目完成"])
```

**成员管理细则**（FR-PROJ-007~010）：添加成员（owner/manager/admin 可操作）· 修改成员角色（仅 owner/admin）· 移除成员（**不可移除最后一个 owner**）。审核人配置（FR-PROJ-011~012）为项目级覆盖，**优先于** §4.2 `resolveReviewer` 的组织树回溯。

#### 2.4.3 任务管理业务流程

> 以 7 状态机为主轴，标注每个流转的触发 FR、操作者与门禁。状态转换全集见 §8.2 / §8.3；⚑ = 必填字段门禁。

```mermaid
graph TD
  C(["➕ 创建任务<br/>FR-TASK-002"]) --> RC{"创建人角色？"}
  RC -->|"owner 创建（免审）"| UN["unplanned<br/>未排期"]
  RC -->|"非 owner 创建"| PA["pending_approval<br/>待审核"]
  PA -->|"FR-TASK-021 owner 通过"| UN
  PA -.->|"FR-TASK-021 owner 驳回 ⚑原因"| CA(["cancelled<br/>已取消 ✅"])
  UN -->|"FR-TASK-006 分配（owner 直接 / 非 owner 待审）"| P["pending<br/>待处理"]
  UN -->|"FR-TASK-007 认领（本人）"| P
  P -->|"FR-TASK-008 开始执行（负责人）"| IP["in_progress<br/>进行中"]
  IP -->|"FR-TASK-023 实时记工时 / 进度"| IP
  IP -->|"FR-TASK-009 提交 ⚑工时（负责人）"| IR["in_review<br/>待验收"]
  IR -->|"FR-TASK-010 通过（owner 终审）"| CO(["completed<br/>已完成 ✅"])
  IR -->|"FR-TASK-011 驳回 ⚑意见（owner）"| RJ["rejected<br/>已驳回"]
  RJ -->|"FR-TASK-012 重启（负责人）"| IP
  UN -.->|"FR-TASK-013 取消 ⚑原因"| CA
  P -.->|"FR-TASK-013 取消 ⚑原因"| CA
  IP -.->|"FR-TASK-013 取消 ⚑原因"| CA
  P -.->|"FR-TASK-014 重分配（reviewer=owner 重算）"| P
  IP -.->|"FR-TASK-014 重分配"| IP
```

**门禁（⚑ 必填，双端校验）**：`submit` 必填 `actualHours` · `reject` 必填 `comment` · `cancel` 必填 `cancelReason`。

**旁挂功能**：子任务（FR-TASK-016，2 层、不独立审核）· 协作人（FR-TASK-019~020，可查看不可流转）· 看板拖拽（FR-TASK-015，跨列拖拽触发对应流转，非法转换回滚）· 审核记录（FR-TASK-017~018，approve/reject 自动生成、不可改删）· 多项目关联（FR-TASK-024）· 标签分组（FR-TASK-025）。

> 终态 `completed` / `cancelled` 不可逆；`in_review` 不可取消（审核中只能通过 / 驳回）。所有流转乐观锁并发保护，冲突返回 409。

---

## 3. 名词与角色定义

**术语表**

| 术语 | 标识符（英） | 定义 | 备注 |
| --- | --- | --- | --- |
| 物化路径 | `path` | Department.path 字段，存储从根到当前节点的 ID 路径（如 `/1/3/5`），用于高效子树查询 | org-scope 与 canAssignTo 的基础 |
| 审核门禁 | — | submit 强制 actualHours、reject 强制 comment、cancel 强制 reason 的约束 | 质量闭环核心 |
| 乐观锁 | — | 状态流转时 `UPDATE WHERE id=? AND status=?`，冲突返回 409 | 并发安全机制 |
| 审核链路 | `resolveReviewer` | 任务审核人的自动计算规则：优先项目级覆盖 → 否则沿部门树向上找 leader | §4.2 |
| 跨层级指派 | `canAssignTo` | 上级可将任务指派给组织架构树下任意层级的下级（path 前缀匹配） | §4.2 |
| sortOrder | `sortOrder` | 看板卡片排序字段（float），中值插值减少重排 | 看板拖拽 |
| 三层权限 | — | 功能权限(RBAC) × 项目权限(ProjectMemberRole) × 组织架构数据权限(org-scope) | 核心差异化 |

**角色表**

| 角色 code | 角色名称 | 权限码数 | 数据可见范围 | 任务支配权 |
| --- | --- | --- | --- | --- |
| system_admin | 系统管理员 | 13（运维子集，见 §4.1） | 全部数据（审计只读） | **不执行业务操作**：仅权限分配、组织架构维护、数据审计；不创建/指派/审核/删除项目与任务 |
| dept_leader | 部门负责人 | 11 | 本部门 + 所有下级部门全部数据 | 本部门及下级部门内可指派/审核，受 org-scope 和 canAssignTo 约束 |
| project_owner | 项目负责人 | 9 | 所负责项目的全部数据 | 本人项目内可指派/审核/编辑/删除，受项目权限约束 |
| team_leader | 组长 | 8 | 本组 + 下级组成员的任务 | 本组内可指派/审核，受 org-scope 约束 |
| member | 普通成员 | 6 | 仅自己 assigned / created / collaborator 的任务 | 仅可创建/编辑/认领任务，不可指派/审核/删除 |

---

## 4. 全局规则（横切契约，集中一处被引用）

### 4.1 权限模型（RBAC 权限码 × 角色映射）

| 权限码 | 含义 | system_admin | dept_leader | project_owner | team_leader | member |
| --- | --- | :-: | :-: | :-: | :-: | :-: |
| department:create | 创建部门 | ✓ | | | | |
| department:edit | 编辑部门 | ✓ | | | | |
| department:delete | 删除部门 | ✓ | | | | |
| department:view | 查看部门 | ✓ | ✓ | | ✓ | ✓ |
| user:create | 创建用户 | ✓ | ✓ | | | |
| user:edit | 编辑用户 | ✓ | ✓ | | | |
| user:disable | 停用用户 | ✓ | | | | |
| user:view | 查看用户 | ✓ | ✓ | | ✓ | ✓ |
| role:manage | 管理角色 | ✓ | | | | |
| project:create | 创建项目 | | ✓ | ✓ | ✓ | ✓ |
| project:edit | 编辑项目 | | | ✓ | | |
| project:delete | 删除项目 | | | ✓ | | |
| project:archive | 归档项目 | | | ✓ | | |
| project:view | 查看项目 | ✓ | ✓ | ✓ | ✓ | ✓ |
| task:create | 创建任务 | | ✓ | ✓ | ✓ | ✓ |
| task:edit | 编辑任务 | | | ✓ | ✓ | ✓ |
| task:delete | 删除任务 | | | ✓ | | |
| task:assign | 分配任务 | | ✓ | ✓ | ✓ | ✓ |
| task:review | 审核任务 | | ✓ | ✓ | ✓ | |
| task:view | 查看任务 | ✓ | ✓ | ✓ | ✓ | ✓ |
| system:config | 系统配置 | ✓ | | | | |
| logs:view | 查看日志 | ✓ | ✓ | | | |

> **system_admin 权限边界**：仅保留运维相关权限（部门/用户/角色维护 + 系统配置 + 日志查看 + 各实体 view 用于审计），**不含任何业务写权限**（项目创建/编辑/删除/归档、任务创建/编辑/删除/分配/审核）。业务操作由业务角色（dept_leader / project_owner / team_leader / member）承担，职责分离。

> **project:create 全员可用**：所有业务角色（含 member）均可**发起**项目创建；其中 **member 发起需直属 dept_leader 审批**（FR-PROJ-013，pending_approval → active/rejected），dept_leader / project_owner / team_leader 发起直接立项并通知项目负责人。

**实现机制**：每个写接口必须在 handler 首行调用 `requirePermission(userId, '<code>')`，返回非 null 即 `return denied`。`system_admin` **不再短路放行业务权限**——按权限码严格校验，仅持有上表的运维子集；保留全部数据可见用于审计排查。权限集 Redis 缓存 60s TTL。**新增写接口必须同步补权限码与角色映射到 seed 数据。**

> ⚠️ **代码侧同步（技术 TODO）**：`src/lib/permissions` 的 `checkPermission` 需移除 system_admin 业务超管短路；`prisma/seed.ts` 的 `ROLE_PERMISSION_MAP` 中 system_admin 角色映射需同步收窄为运维子集（删除 project:* / task:* 业务写权限码）。

### 4.2 数据权限（org-scope）

> 原则：**上级可见下级数据**。

| 函数 | 用途 | 调用场景 |
| --- | --- | --- |
| `buildOrgScopeFilter(userId, deptId, roles)` | 通用列表过滤（admin 全见 / leader 见本部门+下级 / member 仅见本人） | 用户列表、项目列表 |
| `buildTaskScopeFilter(userId, deptId, roles)` | 任务列表专用（leader 额外含下属 assigned 的任务） | 任务列表 GET |
| `canAssignTo(assignerId, targetUserId)` | 跨部门指派校验（target.path 以 assigner.path 为前缀） | 任务创建/重新分配 |
| `resolveReviewer(projectId, assigneeId)` | 审核人解析：**默认 = 项目负责人(owner) 终审**（无论任务创建人/负责人职级高低）；项目级配置 FR-PROJ-012 可指定代审人覆盖，但**终审权仍归 owner** | 任务创建/重新分配 |

**铁律**：列表查询 `where` 必须叠加 scope filter；上级可见下级数据；指派不限于直属下级（path 前缀匹配放行）。

**审核铁律**：项目相关审核事项的**终审权归项目负责人(owner)**，无论任务创建人/负责人在组织架构中的职级高低（法人、上级领导均不可绕过 owner 终审）；v1.0 单级审核 reviewer=owner，多级审核留 v1.x（见 §0 Q8）。

### 4.3 统一 API 响应契约

所有 `/api/v1/**` 返回 `{ code, data, message }`（`code: 0` 成功）。

| helper | HTTP | code | 用途 |
| --- | --- | --- | --- |
| `success(data, msg?)` | 200 | 0 | 成功返回 |
| `paginated(list, total, page, pageSize)` | 200 | 0 | 分页返回 |
| `badRequest(msg)` | 400 | 40001 | 参数错误 |
| `unauthorized(msg?)` | 401 | 40101 | 未登录 |
| `forbidden(msg?)` | 403 | 40301 | 权限不足 |
| `notFound(msg?)` | 404 | 40401 | 资源不存在 |
| `conflict(msg)` | 409 | 40901 | 状态冲突 |

**分页约定**：`?page=1&pageSize=20`（默认 20，max 100）；响应 `{ list, total, page, pageSize }`。轻量返回 `?fields=id,name` 仅返回指定字段。

> 📄 **接口 Request/Response body 单一信源**：各端点的入参/出参 schema、字段类型、错误 message 详见 [Workbit API 设计文档](../specs/2026-06-16-workbit-api-design.md)。本 PRD 各 FR 的「接口」段仅保留 `METHOD + path + 权限码` 骨架供评审（权限边界可见即可），body 权威定义在 API 文档，由 AI 从 `schema.prisma` + FR 字段属性表推导补全。

### 4.4 错误码表

| 场景 | HTTP | code | message 示例 |
| --- | --- | --- | --- |
| 参数缺失 | 400 | 40001 | "projectId and title are required" |
| 超长分页 | 400 | 40001 | "pageSize must be ≤ 100" |
| 未登录 | 401 | 40101 | "Unauthorized" |
| 权限不足 | 403 | 40301 | "Missing permission: task:assign" |
| 越权指派 | 403 | 40301 | "Cannot assign to this user" |
| 资源不存在 | 404 | 40401 | "Task not found" |
| 非法状态转换 | 409 | 40901 | "Cannot approve task in current status" |
| 并发冲突 | 409 | 40901 | "Task status has changed, please refresh" |
| 子任务未完成 | 400 | 40001 | "Cannot submit: subtasks not completed" |
| 审核人未找到 | 400 | 40001 | "No reviewer found for this assignee" |
| 必填字段缺失 | 400 | 40001 | "actualHours is required for submit" |
| 部门非空 | 400 | 40001 | "该部门下存在成员，无法删除" |
| 邮箱已存在 | 400 | 40001 | "邮箱已存在" |
| 密码过短 | 400 | 40001 | "密码至少 6 位" |

### 4.5 通用约束

- **分页**：默认 20 条/页，最大 100 条/页。排序参数 `?sort=createdAt&order=desc`。
- **时区**：服务端 UTC，前端渲染时按浏览器本地时区转换。
- **软删除**：用户停用为 `status=disabled`（非物理删除）；项目归档为 `status=archived`；任务无软删除，仅终态 `cancelled`。
- **审计日志**：`OperationLog` 含 `prevHash` + `hash`（SHA-256 哈希链），通过 `verifyAuditChain()` 校验完整性。
- **乐观锁**：所有任务状态流转 API 使用 `WHERE id=? AND status=?`，影响行数 = 0 返回 409。
- **task-machine 统一收口**：所有状态变更必须经过 `task-machine` 校验合法性，禁止在 API handler 里硬编码状态判断。

### 4.6 实现约束（AI 编码硬约定，写代码前必读）

- **枚举禁传 string 字面量**：Prisma 枚举字段用枚举成员（`TaskStatus.in_review`），不用 `'in_review'`
- **`useSearchParams` 必包 `<Suspense>`**：否则静态预渲染失败（Next.js 14）
- **写接口必鉴权**：handler 首行调用 `requirePermission(user.id, '<code>')`，返回非 null 即 `return denied`
- **列表查询必叠 org-scope filter**：where 必须含 `buildOrgScopeFilter` 或 `buildTaskScopeFilter` 的结果（§4.2）
- **新增写接口必须同步补 seed**：权限码 + 角色映射写入 `PERMISSIONS` / `ROLE_PERMISSION_MAP`
- **类型显式**：`useState` 等明确泛型，避免 `never[]` 推断
- **不提交 `.env`**：已在 `.gitignore`；密钥仅放本地 `.env` 或部署密管，不入库
- **task-machine 统一收口**：所有状态变更必须经过 `getTaskTransitions()` 校验合法性

### 4.7 AI 实现护栏（防幻觉）

> AI 在编码/生成 UI/写文档时最常见的幻觉：自行添加 PRD 未定义的功能、字段、枚举值、组件、依赖。以下规则收束 AI 的自由裁量空间，每条对应可验证的检查方式。

**范围边界**

| # | 规则 | 违规示例 | 检查方式 |
|---|------|---------|---------|
| R1 | 仅实现 §1.3 In-Scope 所列特性的 FR，不自行添加功能 | 实现"任务评论"但 §1.3 无对应 F-ID | grep FR-ID vs §1.3 范围表 |
| R2 | §1.3 Out-of-Scope 列出的功能严禁实现，即使"技术上简单" | 实现 SSO 登录但 §1.3 明确排除 | 比对代码模块与 Out-of-Scope 清单 |
| R3 | §10.3 后续版本的功能不在当前版本实现 | v1.0 实现了看板拖拽但看板属 v1.1 | 检查路由/模块是否匹配后续版本清单 |

**数据与接口边界**

| # | 规则 | 违规示例 | 检查方式 |
|---|------|---------|---------|
| R4 | 所有字段以 §6.1 Prisma schema 为唯一来源，不自行增删字段 | 给 Task 表加 AI 推测的 tags 字段 | diff `schema.prisma` vs 代码模型 |
| R5 | 枚举值以 §6.4 为全集，不新增/删除枚举成员 | 新增 onboarding 状态但 §6.4 无此成员 | grep 枚举值 vs §6.4 表 |
| R6 | API 端点以各 FR 接口声明为准，不自行增加未声明的端点 | 新增 `/api/v1/tasks/batch-delete` 不在任何 FR 中 | 比对 routes 文件与 FR 接口汇总 |

**UI 边界**

| # | 规则 | 违规示例 | 检查方式 |
|---|------|---------|---------|
| R7 | 组件仅使用设计规范列出的组件及变体，不自创组件类型 | 用 Timeline 组件但设计规范无此组件 | 比对组件目录与设计规范 §组件清单 |
| R8 | 颜色以 §6.4 枚举色 + 设计规范 §令牌为全集，不自行取色 | 标签用 `#8B5CF6` 但不在任何令牌中 | grep hex 值 vs 令牌表 + §6.4 |
| R9 | 文案口吻遵循设计规范 §文案，不自创提示语风格 | Toast 出现"操作成功啦😊"卖萌语气 | 抽查 UI 文案 vs 设计规范 |

**技术栈边界**

| # | 规则 | 违规示例 | 检查方式 |
|---|------|---------|---------|
| R10 | 不引入 PRD/CLAUDE.md 未声明的第三方依赖 | `npm install lodash` 但技术栈未列出 | diff package.json vs 已声明依赖 |
| R11 | 代码风格遵循 CLAUDE.md 编码约定 + §4.6 实现约束 | `useState()` 无泛型推断 `never[]` | lint + typecheck |

**AI 自检清单（每个 FR 实现完成后必过，逐项勾选）**

- [ ] R1~R3 范围边界：功能在 In-Scope，未做 Out-of-Scope / 后续版本
- [ ] R4~R6 数据边界：字段/枚举/API 与 PRD 一致，无自增项
- [ ] R7~R9 UI 边界：组件/颜色/文案在设计规范内
- [ ] R10~R11 技术栈边界：无新增依赖，lint + typecheck 通过

---

## 5. 设计规范 Design System（UI 单一信源）

> 完整设计令牌、组件变体×尺寸×状态、动效、可访问性细则独立维护于 [Workbit 设计规范](../specs/2026-06-16-workbit-design-spec.md)。
> PRD 正文仅保留直接影响 FR UI 描述和 AC 的交叉约束，其余细则引用设计规范文档。

### 5.1 设计基调

- **风格关键词**：Industrial Serenity（工业宁静）——深色主题、高信息密度、蓝紫单一强调色贯穿全局
- **设计哲学**：整体幽暗但不压抑，卡片有明显阴影层次，图标线性风格轻量
- **参考产品**：Linear / Notion 的简洁专业感

### 5.2 与 PRD 的交叉约束

以下约束直接影响 FR 的 UI 描述和 AC，保留于此便于引用：

- **枚举语义色**：状态/标签等语义色以 §6.4 枚举定义表为唯一来源（值 → hex → Tailwind），不重复定义
- **通用状态（9 态）**：默认 / hover / active / focus / disabled / loading / 空 / 错误 / 无权限——每个 FR 的 UI 描述和 DoD 必须覆盖
- **组件规范**：按钮（主/次/文字/危险）· 表单控件 · 表格 · 卡片 · 看板列与卡片 · 模态 · 标签 Tag · 头像 · 分页 · Toast——每类组件的变体 × 尺寸 × 状态见设计规范文档
- **图标库**：Lucide（`lucide-react`），尺寸默认 `w-4 h-4`（16px），大号 `w-5 h-5`（20px）
- **可访问性**：对比度 ≥ 4.5:1；键盘可达；`aria-label` 覆盖图标按钮和拖拽手柄
- **文案口吻**：按钮动词优先（创建/保存/删除/取消/提交/通过/驳回）、空状态有引导（"暂无{实体}，{引导动作}"）、错误提示标明原因+动作。中文内部工具语气。

**关键令牌速查**

| 类别 | 令牌 | 值 |
| --- | --- | --- |
| 主背景 | — | `#0f1117` |
| 卡片/面板背景 | — | `#1a1d26` |
| 侧边栏背景 | — | `#0a0c12` |
| 强调色主 | — | `#6366f1`（indigo-500） |
| 强调色辅 | — | `#8b5cf6`（violet-500） |
| 主文字 | — | `#f1f5f9` |
| 次要文字 | — | `#94a3b8` |
| 卡片圆角 | — | `12px`（`rounded-xl`） |
| 看板列宽 | — | `320px` |

> 完整令牌（色彩全集、字体阶梯、间距栅格、阴影、动效时长）见设计规范文档。

---

## 6. 数据模型（单一信源，被各 FR 引用）

### 6.1 数据模型（工程文件引用）

> **数据模型以 Prisma schema 为单一信源，由技术侧维护，本 PRD 不展开字段级定义。** ER 关系、表结构、字段类型 / 约束 / 索引一律以 schema 为准，避免与代码 drift；本节仅保留产品语义必需的速览。

| 项 | 位置 / 说明 |
| --- | --- |
| Schema 定义（18 表） | [prisma/schema.prisma](../../../prisma/schema.prisma) |
| 迁移版本 | `prisma/migrations/`（baseline = `20260615112853_init`） |
| 种子数据（角色 × 权限码） | [prisma/seed.ts](../../../prisma/seed.ts) |

**五域划分（18 表）**：组织架构域（`Department` / `User`）· 权限域（`Role` / `UserRole` / `Permission` / `RolePermission`）· 项目域（`ProductLine` / `Project` / `ProjectMember` / `ProjectReviewerConfig`）· 任务域（`Task` / `TaskCollaborator` / `TaskReview`）· 通用服务域（`Notification` / `UserNotificationPref` / `OperationLog` / `File` / `SystemConfig`）。

**核心实体产品语义**（字段级定义见 schema，后置由技术人员补充）：

| 实体 | 产品语义关键字段 | 备注 |
| --- | --- | --- |
| `Department` | `path` / `level`（物化路径树形） | org-scope 与 canAssignTo 的基础 |
| `User` | `departmentId`（**必填**，成员必须归属一个部门） | 项目审批人解析依赖部门归属（FR-PROJ-013） |
| `Project` | `status`(5 态) / `ownerId`（**项目内唯一**） | owner = 项目负责人，终审权归 owner；状态机见 §8 |
| `Task` | `status`(**8 态**含 pending_approval) / `assigneeId` / `reviewerId` / `parentTaskId`（**最大 2 层嵌套**） / `sortOrder` | 状态机载体，枚举见 §6.4；子任务≤2 层（FR-TASK-016） |
| `TaskProjectLink` | `taskId` / `projectId` | 任务多项目关联（主项目 = `Task.projectId` 驱动权限，关联项目仅可见，FR-TASK-024） |
| `Tag` / `TaskTag` | `projectId`（项目内）/ `taskId` | 项目内标签 + 任务多标签关联（FR-TASK-025） |
| `TaskProgressLog` | `hours` / `note` / `userId` / `createdAt` | 任务进度工时流水（FR-TASK-023），累计 `actualHours` |
| `OperationLog` | `prevHash` + `hash`（SHA-256 哈希链） | 审计完整性，`verifyAuditChain()` 校验 |
| `ProjectReviewerConfig` | 项目级审核人覆盖 | 默认 owner 终审（§4.2）；配置可指定代审人，**终审权仍归 owner** |
| `TaskReview` | `action`(approve/reject) / `comment` | 审核记录，reject 必填 comment，不可改删 |

> ⚠️ 后续字段变更（新增列、改约束、加索引）由技术侧在 schema 落地并提交迁移，**不再回写本节字段表**。

### 6.4 枚举集中定义

> 枚举字段禁传 string 字面量，用枚举成员。一张表收齐 DB 值 → 展示文案 → UI 颜色，AI 生成 UI 时不用跨章取数据。

**TaskStatus（8 个）**

| 枚举成员 | DB 值 | 展示文案 | 颜色 hex | Tailwind | 终态 |
| --- | --- | --- | --- | --- | :-: |
| pending_approval | PENDING_APPROVAL | 待审核 | `#a78bfa` | `bg-violet-400` | |
| unplanned | UNPLANNED | 未排期 | `#64748b` | `bg-slate-500` | |
| pending | PENDING | 待处理 | `#eab308` | `bg-yellow-500` | |
| in_progress | IN_PROGRESS | 进行中 | `#3b82f6` | `bg-blue-500` | |
| in_review | IN_REVIEW | 待验收 | `#8b5cf6` | `bg-violet-500` | |
| completed | COMPLETED | 已完成 | `#22c55e` | `bg-green-500` | ✓ |
| rejected | REJECTED | 已驳回 | `#ef4444` | `bg-red-500` | |
| cancelled | CANCELLED | 已取消 | `#6b7280` | `bg-gray-500` | ✓ |

**TaskPriority（4 个）**

| 枚举成员 | DB 值 | 展示文案 | 颜色 hex | Tailwind |
| --- | --- | --- | --- | --- |
| urgent | URGENT | 紧急 | `#ef4444` | `bg-red-500` |
| high | HIGH | 高 | `#f59e0b` | `bg-amber-500` |
| medium | MEDIUM | 中 | `#3b82f6` | `bg-blue-500` |
| low | LOW | 低 | `#9ca3af` | `bg-gray-400` |

**ProjectStatus（5 个）**：`pending_approval`（待立项审批）/ `active`（进行中）/ `completed`（已完成）/ `archived`（已归档）/ `rejected`（审批驳回，不立项）
**ProjectMemberRole（3 个）**：`owner` / `manager` / `member`
**UserStatus（2 个）**：`active` / `disabled`
**ReviewAction（2 个）**：`approve` / `reject`
**NotificationType（10 个）**：`assign` / `review_request` / `review_result` / `collaborator_added` / `deadline_reminder` / `task_cancelled` / `project_approval_request`（项目审批请求，通知 dept_leader）/ `project_approval_result`（项目审批结果，通知创建人）/ `project_created`（立项成功，通知项目负责人）/ `project_member_added`（被加入项目，通知被加成员）
**NotificationChannel（4 个）**：`in_app` / `feishu` / `both` / `none`

---

## 7. 功能需求 FR

### 7.0 FR 依赖与实现顺序（Story Map）

> 用 ASCII 依赖图 + 轮次表画出所有 FR 的依赖关系和推荐实现顺序，AI 据此判断「先做哪个、哪些可并行」。

**依赖图**（箭头 = `← 依赖`）

```text
Round 0 · 地基（无依赖，最先做，所有人依赖它们）

  FR-AUTH-001 登录/鉴权
  FR-AUTH-002 获取当前用户
  FR-AUTH-004 登出
  FR-ORG-001 部门列表与树
  FR-ORG-011 角色列表与权限
  FR-ORG-012 角色权限配置
  FR-ORG-013 权限项列表

    ↓ ──────────── 以上完成后进入 Round 1 ──────────── ↓

Round 1 · 组织架构完成 + 核心实体 CRUD（依赖 Round 0）

  FR-ORG-002 创建部门          ← 依赖 FR-ORG-001
  FR-ORG-003 部门详情           ← 依赖 FR-ORG-001
  FR-ORG-004 编辑部门           ← 依赖 FR-ORG-002
  FR-ORG-005 删除部门           ← 依赖 FR-ORG-002
  FR-ORG-006 用户列表           ← 依赖 FR-ORG-001 + FR-AUTH-002
  FR-ORG-007 创建用户           ← 依赖 FR-ORG-006 + FR-ORG-011
  FR-ORG-008 用户详情           ← 依赖 FR-ORG-006
  FR-ORG-009 编辑用户           ← 依赖 FR-ORG-008
  FR-ORG-010 停用用户           ← 依赖 FR-ORG-009
  FR-PROJ-001 项目列表          ← 依赖 FR-AUTH-002 + FR-ORG-001
  FR-PROJ-002 创建项目          ← 依赖 FR-PROJ-001
  FR-PROJ-003 项目详情          ← 依赖 FR-PROJ-001
  FR-PROJ-007~010 项目成员管理   ← 依赖 FR-PROJ-002
  FR-AUTH-003 修改密码          ← 依赖 FR-AUTH-002

    ↓ ──────────── 以上完成后进入 Round 2 ──────────── ↓

Round 2 · 项目完成 + 任务核心（依赖 Round 1）

  FR-PROJ-004 编辑项目          ← 依赖 FR-PROJ-003
  FR-PROJ-005 归档项目          ← 依赖 FR-PROJ-004
  FR-PROJ-006 恢复归档          ← 依赖 FR-PROJ-005
  FR-PROJ-011~012 审核人配置    ← 依赖 FR-PROJ-003
  FR-TASK-001 任务列表          ← 依赖 FR-PROJ-001 + FR-ORG-006
  FR-TASK-002 创建任务          ← 依赖 FR-TASK-001 + FR-ORG-007
  FR-TASK-003 任务详情          ← 依赖 FR-TASK-001
  FR-TASK-004 编辑任务          ← 依赖 FR-TASK-003
  FR-TASK-005 删除任务          ← 依赖 FR-TASK-002
  FR-TASK-016 子任务管理        ← 依赖 FR-TASK-002
  FR-PROJ-013 项目创建审批     ← 依赖 FR-PROJ-002（member 创建走审批）
  FR-PROJ-014 项目负责人变更    ← 依赖 FR-PROJ-007~010
  FR-TASK-021 任务审核          ← 依赖 FR-TASK-002（非 owner 创建/指派走审批）
  FR-TASK-024 任务关联项目      ← 依赖 FR-TASK-002
  FR-TASK-025 任务标签          ← 依赖 FR-TASK-002

    ↓ ──────────── 以上完成后进入 Round 3 ──────────── ↓

Round 3 · 核心流程（依赖 Round 2，串行依赖链）

  FR-TASK-006 assign 分配       ← 依赖 FR-TASK-002 + FR-ORG-007
  FR-TASK-007 claim 认领        ← 依赖 FR-TASK-002
  FR-TASK-008 start 执行        ← 依赖 FR-TASK-006 or FR-TASK-007
  FR-TASK-009 submit 提交       ← 依赖 FR-TASK-008            ← 审核链起点
  FR-TASK-010 approve 通过      ← 依赖 FR-TASK-009            ← 审核链
  FR-TASK-011 reject 驳回       ← 依赖 FR-TASK-009            ← 审核链
  FR-TASK-012 restart 重启      ← 依赖 FR-TASK-011
  FR-TASK-013 cancel 取消       ← 依赖 FR-TASK-006
  FR-TASK-014 reassign 重分配   ← 依赖 FR-TASK-006
  FR-TASK-017~018 审核记录      ← 依赖 FR-TASK-010 + FR-TASK-011
  FR-TASK-022 指派冲突检测      ← 依赖 FR-TASK-006（时间/工作量风险提示）
  FR-TASK-023 任务进度更新      ← 依赖 FR-TASK-008（实时记工时/事项）

    ↓ ──────────── 以上完成后进入 Round 4 ──────────── ↓

Round 4 · 体验增强（依赖 Round 3，大部分可并行）

  FR-DASH-001 工作台概览        ← 依赖 FR-TASK-001 + FR-PROJ-001
  FR-DASH-002 我的任务          ← 依赖 FR-TASK-001
  FR-DASH-003 审核队列          ← 依赖 FR-TASK-009
  FR-TASK-015 看板拖拽          ← 依赖 FR-TASK-006~014
  FR-TASK-019~020 协作人        ← 依赖 FR-TASK-002
  FR-CAL-001 日历月视图         ← 依赖 FR-TASK-001
  FR-NOTI-001 通知列表          ← 依赖 FR-TASK-006~014（触发源）
  FR-NOTI-002 标记已读          ← 依赖 FR-NOTI-001
  FR-NOTI-003 全部已读          ← 依赖 FR-NOTI-001
  FR-NOTI-004 未读计数          ← 依赖 FR-NOTI-001
  FR-NOTI-005 飞书推送          ← 依赖 FR-NOTI-001

    ↓ ──────────── 以上完成后进入 Round 5 ──────────── ↓

Round 5 · 数据与辅助（依赖 Round 4，可并行）

  FR-ANALYTICS-001 个人效率     ← 依赖 FR-TASK-001
  FR-ANALYTICS-002 项目统计     ← 依赖 FR-TASK-001 + FR-PROJ-001
  FR-ANALYTICS-003 团队统计     ← 依赖 FR-TASK-001 + FR-ORG-006
  FR-ANALYTICS-004 周报         ← 依赖 FR-ANALYTICS-001~003
  FR-ANALYTICS-005 月报         ← 依赖 FR-ANALYTICS-001~003
  FR-ANALYTICS-006 数据导出     ← 依赖 FR-ANALYTICS-001~003
  FR-NOTI-006~007 通知偏好      ← 依赖 FR-NOTI-001
  FR-SYS-001~004 产品线管理     ← 无依赖
  FR-SYS-005~006 系统配置       ← 无依赖
  FR-SYS-007 操作日志           ← 依赖 FR-AUTH-001
  FR-SYS-008~011 文件附件       ← 依赖 FR-TASK-002
  FR-SYS-012 全局搜索           ← 依赖 多实体数据就绪
  FR-SYS-013~014 个人资料       ← 依赖 FR-AUTH-002
  FR-PROJ-015 项目健康度        ← 依赖 FR-PROJ-003 + FR-TASK-001（**v1.1**，前置编写）
```

**轮次表**

| 轮次 | 含义 | FR 数量 | 可并行？ | 出口标准 |
| --- | --- | --- | --- | --- |
| R0 | 地基 | 7 FR | ✅ 可并行 | 登录可用 + 部门树可查 + 角色权限可配 |
| R1 | 组织架构+实体 CRUD | 14 FR | ✅ 部门 CRUD 内部串行、用户 CRUD 内部串行、项目 CRUD 内部串行；三条线可并行 | 部门/用户/项目可 CRUD |
| R2 | 项目完成+任务 CRUD+审批/关联/标签 | 17 FR | ✅ 项目线 / 任务线 / 审批线可并行 | 项目全生命周期 + 任务 CRUD + 创建审批 + 关联项目 + 标签 |
| R3 | 核心流程+指派冲突/进度 | 14 FR | 审核链(4 FR) 与流转(5 FR) 与冲突/进度(2 FR) 可部分并行 | 全状态流转 + 审核闭环 + 指派冲突 + 进度更新可演示 |
| R4 | 体验增强 | 14 FR | ✅ 看板/日历/Dashboard/通知/协作人均可并行 | 各模块独立可演示 |
| R5 | 数据与辅助 | 18 FR | ✅ 所有 P2 模块可并行 | 全功能就绪 |

> **与 §1.5 的关系**：§1.5 给管理层看的里程碑（M1/M2/M3），此处给 AI 看的 FR 级实现顺序。两者对齐但不重复——§1.5 按交付阶段分组，此处按代码依赖拓扑分组。

---

### 7.1 认证与会话（AUTH）

#### FR-AUTH-001 邮箱密码登录

**Story**：作为用户，我需要通过邮箱和密码登录系统，以便访问受保护的功能。

**优先级**：P0 · 见 §1.4 F-AUTH-01　|　**依赖**：§4.3、§6 User

**Mental Model** ⭐
> "我打开 Workbit，输入公司邮箱和密码就能登录。如果输错了它会告诉我哪里不对，不会让我猜。登录后一段时间内不用重复登。"

**业务规则** ⭐
- 使用 NextAuth Credentials Provider，JWT 策略，有效期 7 天
- 密码 bcryptjs 哈希比对
- `disabled` 用户不可登录，返回 401 "账号已被停用"
- 默认管理员 `admin@company.com` / `admin123`（仅 seed 数据，生产部署后立即改密）
- v1.0 无密码错误锁定机制（见 Q6）

**数据契约**
- 实体：§6 User（读取：email, passwordHash, status, department, userRoles）
- 枚举：§6.4 UserStatus.active

**接口**
- `POST /api/auth/callback/credentials` — NextAuth 内置
- 入参：`{ email, password }`；出参：JWT session token
- 错误：401 "邮箱或密码错误，或账号已被停用"

**验收标准 AC**
```gherkin
Scenario: 有效凭据登录成功
  Given 用户邮箱为 admin@company.com
    And 用户状态为 active
  When 用户输入正确密码并提交登录
  Then 返回 JWT session token
    And 前端跳转至 /dashboard

Scenario: 错误密码登录失败
  Given 用户邮箱为 admin@company.com
  When 用户输入错误密码并提交登录
  Then 返回 401
    And 页面显示 "邮箱或密码错误"

Scenario: 停用账号登录被拒
  Given 用户状态为 disabled
  When 用户使用正确凭据登录
  Then 返回 401
    And 提示 "账号已被停用"
```

**界面与交互 UI/UX**
- 入口：`/login`
- 布局：居中卡片（max-w-sm），深色主题背景 `#0f1117`
- 组件：邮箱输入框 + 密码输入框 + 主按钮「登录」（§5.2 主按钮规范）
- 状态：加载（按钮 loading spinner + "登录中..."）/ 错误（顶部红底白字错误条）/ disabled（输入为空时按钮 disabled）
- 文案：标题 "Workbit"，占位符 "admin@company.com"
- UI 验收：UI-AC1 按钮命中 §5.2 主按钮规范；UI-AC2 错误态显示中文错误信息而非英文

**Failure Mode Tree**
```
失败场景：
├── 并发登录（多设备）
│   ├── 表现：用户已在设备 A 登录，又在设备 B 登录
│   ├── 系统行为：各自独立签发 JWT，互不影响（无状态 session）
│   └── 恢复路径：无需额外操作，两个设备均可正常使用
├── NEXTAUTH_SECRET 未配置或过短
│   ├── 表现：JWT 签名不安全，可被伪造
│   ├── 系统行为：部署时校验 SECRET 长度 ≥ 32 字节，不满足则拒绝启动
│   └── 恢复路径：运维生成合规 SECRET 后重启服务
└── 连续输错密码（暴力破解）
    ├── 表现：攻击者尝试大量密码组合
    ├── 系统行为：v1.0 无锁定机制（见 Q6）；v1.1 引入 5 次错误锁定 15 分钟
    └── 恢复路径：v1.0 依赖部署层限流（Nginx rate limit）
```

**⚠️ 风险标记**：NEXTAUTH_SECRET 必须 ≥32 字节随机值，不可使用默认值；v1.0 无暴力破解锁定

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] AC1~3 + UI-AC1~2 测试通过
- [ ] 3 条 Gherkin Scenario → 3 个自动化测试
- [ ] Failure Mode 3 个分支全部覆盖
- [ ] NEXTAUTH_SECRET 校验逻辑就绪
- [ ] 越权用例已纳入 §11.3（SEC-11：未登录访问 API）
- [ ] §4.7 防幻觉自检通过

---

#### FR-AUTH-002 获取当前用户信息

**Story**：作为前端应用，我需要获取当前登录用户的完整信息，以便进行权限判断和 UI 渲染。

**优先级**：P0 · 见 §1.4 F-AUTH-01　|　**依赖**：§4.3、§6 User

**Mental Model** ⭐
> "我登录后，系统应该知道我是谁、在哪个部门、有哪些角色。顶栏显示我的头像和名字，侧边栏根据我的角色显示不同菜单。"

**业务规则** ⭐
- 从 JWT session 解析用户身份
- 返回用户基本信息 + 部门 + 角色列表
- 不返回 passwordHash
- `requireAuth()` wrapper：未登录直接抛错（= 401）

**数据契约**
- 实体：§6 User（读取：id, name, email, phone, position, avatar, status, department, userRoles）

**接口**
- `GET /api/v1/auth/me`
- 鉴权：需要登录（middleware 拦截）
- 出参：`{ id, name, email, phone, position, department: { id, name }, roles: [{ id, name, code }], avatar, status }`

**验收标准 AC**
```gherkin
Scenario: 已登录用户获取信息
  Given 用户已登录且 JWT 有效
  When 请求 GET /api/v1/auth/me
  Then 返回用户完整信息（含部门和角色）
    And 不包含 passwordHash

Scenario: 未登录用户获取信息
  Given 用户未登录
  When 请求 GET /api/v1/auth/me
  Then 返回 401
```

**界面与交互 UI/UX**：无直接页面——API 被全局 layout 和 Sidebar 调用以渲染用户头像/名称/角色。

**Failure Mode Tree**
```
失败场景：
├── JWT 过期
│   ├── 表现：用户正在操作，突然被踢回登录页
│   ├── 系统行为：middleware 检测 JWT 过期返回 401，前端拦截器重定向 /login
│   └── 恢复路径：用户重新登录，恢复操作前状态
└── JWT 被篡改
    ├── 表现：session 中 userId 与实际用户不匹配
    ├── 系统行为：NextAuth 签名校验失败，返回 401
    └── 恢复路径：清除无效 session，重新登录
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 2 条 Gherkin Scenario → 2 个自动化测试
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] session 含 id / departmentId / roles
- [ ] §4.7 防幻觉自检通过

---

#### FR-AUTH-003 修改密码

**Story**：作为用户，我需要修改自己的登录密码，以便保障账号安全。

**优先级**：P0 · 见 §1.4 F-AUTH-01　|　**依赖**：§4.3、FR-AUTH-002

**Mental Model** ⭐
> "我想改密码时，去个人设置里找到修改密码，输入旧密码证明是我本人，再设新密码。改完后当前登录不受影响。"

**业务规则** ⭐
- 必须验证旧密码正确
- 新密码 ≥ 6 位
- 修改后不清除 session
- 仅可修改自己的密码（API 从 session 取 userId）

**接口**
- `PUT /api/v1/auth/password`
- 入参：`{ oldPassword, newPassword }`
- 错误：400 "密码至少 6 位"、400 "当前密码错误"

**验收标准 AC**
```gherkin
Scenario: 修改密码成功
  Given 用户已登录且旧密码正确
    And 新密码为 6 位以上
  When 用户提交修改密码请求
  Then 密码更新成功
    And 当前 session 保持有效

Scenario: 旧密码错误
  Given 用户已登录
  When 用户提交错误的旧密码
  Then 返回 400 "当前密码错误"

Scenario: 新密码过短
  Given 用户已登录且旧密码正确
    And 新密码少于 6 位
  When 用户提交修改密码请求
  Then 返回 400 "密码至少 6 位"
```

**界面与交互 UI/UX**
- 入口：个人资料页 `/profile` → 「修改密码」区域
- 布局：表单区（非 Modal，直接嵌入 profile 页面）
- 组件：旧密码输入框 + 新密码输入框 + 确认新密码输入框 + 主按钮「保存」
- 状态：加载 / 成功 Toast "密码已更新" / 错误行内红字
- 文案：按钮 "修改密码"、"保存"
- UI 验收：UI-AC1 修改成功后显示成功 Toast；UI-AC2 旧密码错误时显示明确错误信息

**Failure Mode Tree**
```
失败场景：
├── 修改他人密码
│   ├── 表现：恶意用户尝试通过篡改请求修改他人密码
│   ├── 系统行为：API 从 session 取 userId，仅校验本人旧密码，无法跨用户操作
│   └── 恢复路径：无需额外恢复——攻击向量被系统设计阻断
└── 修改密码后想恢复旧密码
    ├── 表现：用户忘记新密码
    ├── 系统行为：系统不保留密码历史，无法回退
    └── 恢复路径：联系管理员重置密码（v1.0 暂无管理员重置功能，需直接操作 DB）
```

**⚠️ 风险标记**：密码修改为敏感操作，应记录操作日志；v1.0 无管理员重置密码功能

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] AC1~3 + UI-AC1~2 测试通过
- [ ] 3 条 Gherkin Scenario → 3 个自动化测试
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] 已记录操作日志（§4.5）
- [ ] 越权用例已纳入 §11.3（SEC-12：他人修改我的密码）
- [ ] §4.7 防幻觉自检通过

---

#### FR-AUTH-004 登出

**Story**：作为用户，我需要安全退出登录，以便保护账号安全。

**优先级**：P0 · 见 §1.4 F-AUTH-01　|　**依赖**：NextAuth

**Mental Model** ⭐
> "我点退出登录，系统就该把我踢出去。关掉浏览器后别人打开也登不进来。"

**业务规则** ⭐
- NextAuth 标准登出，清除 JWT session cookie
- 不依赖 Redis（session 无状态 JWT）

**接口**：NextAuth 内置 signOut

**界面与交互 UI/UX**
- 入口：侧边栏底部用户区 → 登出按钮
- 交互：点击后清除 session，跳转 /login
- UI 验收：UI-AC1 登出后 /api/v1/auth/me 返回 401

**Failure Mode Tree**
```
失败场景：
└── 登出后仍可访问缓存页面
    ├── 表现：用户登出后点浏览器后退看到之前页面
    ├── 系统行为：前端 middleware 在每次路由切换时校验 session，API 层校验 JWT
    └── 恢复路径：任何 API 调用返回 401 后前端自动跳转 /login
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] signOut 后 /api/v1/auth/me 返回 401
- [ ] 侧边栏含登出入口
- [ ] §4.7 防幻觉自检通过

---

### 7.2 组织架构管理（ORG）

#### FR-ORG-001 部门列表与树

**Story**：作为管理员/部门负责人，我需要查看完整的部门树结构，以便了解组织全貌。

**优先级**：P0 · 见 §1.4 F-ORG-01　|　**依赖**：§4.2、§4.3、§6 Department

**Mental Model** ⭐
> "我打开组织架构页，左边是部门树，可以展开折叠。点一个部门，右边就显示这个部门的详细信息和成员列表。"

**业务规则** ⭐
- 部门按 `sort` 升序排列
- 树形结构通过 `parentId` 递归构建
- 每个节点显示名称 + 用户数量 + 子部门数量
- 支持 `?fields=id,name` 轻量返回

**接口**
- `GET /api/v1/departments` — 部门列表（含 `_count: { users, children }`）
- 权限码：`department:view`（§4.1）；org-scope：无需过滤（所有登录用户可见组织架构）

**验收标准 AC**
```gherkin
Scenario: 查看部门树
  Given 存在多层部门树（如 总公司→技术部→前端组）
  When 请求部门列表
  Then 返回所有部门
    And 每个部门包含子部门数和用户数

Scenario: 轻量返回
  Given 客户端仅需要部门名列表
  When 请求 ?fields=id,name
  Then 仅返回 id 和 name 字段
```

**界面与交互 UI/UX**
- 入口：侧边栏 → 组织架构（`/departments`）
- 布局：左侧部门树面板 + 右侧用户列表（响应式双栏）
- 组件：递归树组件，展开/折叠箭头按钮，部门名链接到详情，用户数徽章
- 状态：空（无部门时显示引导"暂无部门，点击创建"）/ 加载（骨架屏）/ 错误
- 交互：点击箭头展开/折叠子部门，点击部门名在右侧显示详情
- UI 验收：UI-AC1 树形结构正确展开折叠；UI-AC2 节点显示用户数徽章

**Failure Mode Tree**
```
失败场景：
├── 部门树过深（>10 层）
│   ├── 表现：递归渲染性能下降，页面卡顿
│   ├── 系统行为：v1.0 无深度限制，前端虚拟滚动可缓解
│   └── 恢复路径：管理规范限制部门层级 ≤ 5 层
└── 循环引用（部门 A 的 parentId 指向 B，B 指向 A）
    ├── 表现：树结构无限递归，页面崩溃或请求超时
    ├── 系统行为：创建/编辑部门时校验 path 不包含自身 ID
    └── 恢复路径：管理员修正数据后恢复正常
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 2 条 Gherkin Scenario → 2 个自动化测试
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] 树形渲染正确（展开/折叠/子节点数/用户数）
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-ORG-002 创建部门

**Story**：作为系统管理员，我需要创建部门（可选择父部门），以便构建组织架构树。

**优先级**：P0 · 见 §1.4 F-ORG-01　|　**依赖**：FR-ORG-001、§4.1

**Mental Model** ⭐
> "我点新建部门，填名称、选上级部门、设排序号。系统应该自动把新部门挂到正确的位置，不用我手动算什么路径。"

**业务规则** ⭐
- 自动计算 `path`（父 path + "/" + 新 id）和 `level`（父 level + 1）
- 根部门 parentId 为 null
- path 计算：先创建获取 id → 再回填 path
- 仅 system_admin 可创建（权限码 `department:create`）

**接口**
- `POST /api/v1/departments`
- 权限码：`department:create`（§4.1，仅 system_admin）
- 入参：`{ name, parentId?, sort? }`

**验收标准 AC**
```gherkin
Scenario: 创建子部门
  Given 存在父部门 path="/1" level=0
  When 管理员创建子部门 name="技术部" parentId=父部门ID
  Then 新部门 path="/1/<新ID>" level=1
    And 部门树自动刷新

Scenario: 非管理员创建部门被拒
  Given 当前用户为 member 角色
  When 尝试创建部门
  Then 返回 403 "Missing permission: department:create"
```

**界面与交互 UI/UX**
- 入口：部门树面板顶部 "+ 新建" 按钮
- 组件：Modal 表单（名称必填 + 上级部门下拉选择 + 排序号）
- 状态：加载（保存按钮 loading）/ 错误（行内红字）/ 无权限（按钮不可见）
- UI 验收：UI-AC1 创建成功后部门树自动刷新；UI-AC2 非 admin 不可见新建按钮

**Failure Mode Tree**
```
失败场景：
├── 同名部门
│   ├── 表现：同父部门下创建同名部门
│   ├── 系统行为：v1.0 不强制同名校验，允许创建
│   └── 恢复路径：管理员手动改名或删除重复部门
└── 并发创建
    ├── 表现：两个管理员同时创建部门
    ├── 系统行为：各自独立创建，无冲突（UUID 主键天然隔离）
    └── 恢复路径：无需恢复，两个部门正常创建
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 2 条 Gherkin Scenario → 2 个自动化测试
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] path/level 自动计算正确
- [ ] 已补 `department:create` 权限码与角色映射（§4.6）
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-ORG-003 部门详情

**Story**：作为管理员/部门负责人，我需要查看部门的详细信息，包括父部门、子部门、部门成员。

**优先级**：P0 · 见 §1.4 F-ORG-01　|　**依赖**：FR-ORG-001

**Mental Model** ⭐
> "点一个部门名，就能看到这个部门的所有信息——上级是谁、下属有哪些组、有哪些人在这个部门。"

**接口**
- `GET /api/v1/departments/:id` — 含 parent、children、users
- 权限码：`department:view`（§4.1）

**验收标准 AC**
```gherkin
Scenario: 查看部门详情
  Given 部门存在且有子部门、有成员
  When 请求 GET /api/v1/departments/:id
  Then 返回部门名称、父部门信息、子部门列表、成员列表
```

**界面与交互 UI/UX**
- 入口：部门树点击部门名
- 布局：部门信息头（名称/父部门/层级）+ 子部门列表 + 成员列表（表格）
- UI 验收：UI-AC1 显示父部门名称、子部门列表、成员列表

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 详情数据完整（parent + children + users）
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-ORG-004 编辑部门

**Story**：作为系统管理员，我需要编辑部门名称和排序，以便维护组织架构。

**优先级**：P0 · 见 §1.4 F-ORG-01　|　**依赖**：§4.1、FR-ORG-003

**业务规则** ⭐
- 仅 system_admin 可编辑（权限码 `department:edit`）
- 不可修改 parentId（部门的父子关系通过删除+重建纠正）

**接口**
- `PATCH /api/v1/departments/:id`
- 权限码：`department:edit`（§4.1）
- 入参：`{ name?, sort? }`

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 已补 `department:edit` 权限码（§4.6）
- [ ] 越权用例已纳入 §11.3
- [ ] §4.7 防幻觉自检通过

---

#### FR-ORG-005 删除部门

**Story**：作为系统管理员，我需要删除不再需要的部门（前提：无子部门、无活跃成员、无关联项目）。

**优先级**：P0 · 见 §1.4 F-ORG-01　|　**依赖**：§4.1、FR-ORG-003

**业务规则** ⭐
- 前置校验：子部门数 = 0、活跃用户数 = 0、关联项目数 = 0
- 任一不满足 → 400 拒绝并提示具体原因
- 仅 system_admin 可删除（权限码 `department:delete`）

**接口**
- `DELETE /api/v1/departments/:id`
- 权限码：`department:delete`（§4.1）
- 错误：400 "该部门下存在成员，无法删除" / "该部门下存在子部门，无法删除" / "该部门关联了项目，无法删除"

**验收标准 AC**
```gherkin
Scenario: 删除空部门
  Given 部门无子部门、无成员、无关联项目
  When 管理员删除该部门
  Then 删除成功

Scenario: 删除有成员的部门被拒
  Given 部门有活跃成员
  When 管理员删除该部门
  Then 返回 400 "该部门下存在成员，无法删除"
```

**⚠️ 风险标记**：删除不可逆；关联历史数据（Task、Project）需处理

**Failure Mode Tree**
```
失败场景：
├── 部门被删除后历史任务中的 deptId 悬挂
│   ├── 表现：已删除部门的 ID 残留在关联记录中
│   ├── 系统行为：前置校验确保无活跃关联后才可删除，历史数据保留 deptId 但不再可查
│   └── 恢复路径：历史数据部门字段显示为"已删除"
└── 删除操作被误触
    ├── 表现：管理员误删部门
    ├── 系统行为：前置校验（子部门/成员/项目）提供多道保险
    └── 恢复路径：v1.0 无回收站，需从备份恢复
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 2 条 Gherkin Scenario → 2 个自动化测试
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] 前置校验完备（子部门 + 成员 + 项目）
- [ ] 已补 `department:delete` 权限码（§4.6）
- [ ] §4.7 防幻觉自检通过

---

#### FR-ORG-006 用户列表

**Story**：作为管理员/部门负责人，我需要按多种条件筛选用户列表，以便管理团队。

**优先级**：P0 · 见 §1.4 F-ORG-02　|　**依赖**：§4.2、FR-ORG-001

**Mental Model** ⭐
> "我在用户列表页可以按部门、状态、关键词筛选。leader 自动只能看到自己部门的，看不到平级部门的。每页 20 条，可以翻页。"

**业务规则** ⭐
- 支持筛选：departmentId、status、search（姓名/邮箱模糊搜索）
- 分页默认 20 条/页（max 100）
- 返回部门、角色信息（不含 passwordHash）
- org-scope 过滤：leader 可见本部门+下级，member 仅见自己

**接口**
- `GET /api/v1/users?page=&pageSize=&departmentId=&status=&search=`
- 权限码：`user:view`（§4.1）
- org-scope：叠加 `buildOrgScopeFilter`（§4.2）

**验收标准 AC**
```gherkin
Scenario: 部门负责人查看本部门用户
  Given 当前用户为 dept_leader，部门为技术部
  When 请求用户列表
  Then 返回技术部及下级部门的用户
    And 不包含平级部门（如市场部）的用户

Scenario: 普通成员查看用户列表
  Given 当前用户为 member
  When 请求用户列表
  Then 仅返回自己的用户记录

Scenario: 按状态筛选
  Given 存在 active 和 disabled 用户
  When 筛选 ?status=disabled
  Then 仅返回 disabled 用户
```

**界面与交互 UI/UX**
- 入口：组织架构页面右侧面板（`/departments`）
- 布局：筛选栏（部门下拉 + 状态下拉 + 搜索框）+ 表格 + 分页
- 组件：表格（§5.2），列：姓名/邮箱/部门/职位/角色徽章/状态徽章
- **列表列**
  
  | 列名 | 对应字段 | 排序 | 可筛选 | 宽度 | 说明 |
  | --- | --- | --- | --- | --- | --- |
  | 姓名 | name | 是 | 否 | auto | 主列 |
  | 邮箱 | email | 否 | 否 | 200px | — |
  | 部门 | department.name | 否 | 是(下拉) | 150px | — |
  | 职位 | position | 否 | 否 | 120px | — |
  | 角色 | userRoles[].role.name | 否 | 否 | 150px | 多角色徽章 |
  | 状态 | status | 是 | 是(枚举) | 100px | §6.4 UserStatus 着色 |
  
- 状态：空（"暂无用户"）/ 加载（骨架屏行）/ 错误
- 交互：行点击跳转用户详情，分页控件
- UI 验收：UI-AC1 表格正确渲染角色和状态徽章；UI-AC2 分页控件正常工作；UI-AC3 org-scope 数据隔离正确

**Failure Mode Tree**
```
失败场景：
├── 大数据量部门（>1000 用户）
│   ├── 表现：列表查询变慢，P99 超过 500ms
│   ├── 系统行为：分页默认 20 条限制单次查询量；数据库索引覆盖筛选字段
│   └── 恢复路径：添加更细粒度的部门筛选缩小结果集
└── 部门树变更后用户列表延迟
    ├── 表现：用户刚被调动的部门信息未反映在列表中
    ├── 系统行为：org-scope 直接查 DB 不缓存，实时反映最新数据
    └── 恢复路径：无需恢复——实时查询保证数据一致
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 3 条 Gherkin Scenario → 3 个自动化测试
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] 筛选 + 分页正确
- [ ] 列表查询已叠 org-scope filter（§4.2）
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-ORG-007 创建用户

**Story**：作为管理员/部门负责人，我需要创建新用户账号，以便新员工入职。

**优先级**：P0 · 见 §1.4 F-ORG-02　|　**依赖**：§4.1、FR-ORG-006

**Mental Model** ⭐
> "我填好新员工的姓名、邮箱、初始密码、部门、角色，点创建就行。如果邮箱已经被占用了，系统应该马上告诉我。"

**业务规则** ⭐
- 邮箱唯一校验（返回 400 "邮箱已存在"）
- 密码 ≥ 6 位，bcryptjs 哈希存储
- **部门必填**：成员必须归属一个部门（`departmentId` 非空），用于项目创建审批人解析（FR-PROJ-013：member 创建项目时审批人 = 其所属部门的 dept_leader）
- 支持分配角色（可多选）
- dept_leader 仅能为本部门及下级创建用户

**接口**
- `POST /api/v1/users`
- 权限码：`user:create`（§4.1）
- 入参：`{ name, email, password, phone?, departmentId?, position?, roleIds[] }`

**界面与交互 UI/UX**
- 入口：用户列表顶部 "+ 新增人员" 按钮
- 布局：Modal / 独立表单页
- 组件：姓名 + 邮箱 + 密码生成 + 部门选择 + 角色多选 + 职位
- **表单字段**
  
  | 字段名 | 标签 | 组件类型 | 必填 | 约束/校验 | 默认值 | 可编辑 |
  | --- | --- | --- | --- | --- | --- | --- |
  | name | 姓名 | input | 是 | 1-50 字符 | — | 是 |
  | email | 邮箱 | input | 是 | email 格式 + @unique | — | 是 |
  | password | 初始密码 | input | 是 | ≥ 6 位 | — | 是 |
  | phone | 手机号 | input | 否 | — | — | 是 |
  | departmentId | 部门 | select | 是 | 必选（成员必须归属一个部门，用于项目审批人解析） | — | 是 |
  | position | 职位 | input | 否 | — | — | 是 |
  | roleIds | 角色 | select(multi) | 否 | — | — | 是 |

- UI 验收：UI-AC1 邮箱重复时错误提示；UI-AC2 创建成功后列表自动刷新

**Failure Mode Tree**
```
失败场景：
├── 邮箱重复
│   ├── 表现：用户提交已存在的邮箱
│   ├── 系统行为：数据库 unique 约束返回错误 → API 返回 400 "邮箱已存在"
│   └── 恢复路径：用户修改为其他邮箱后重新提交
└── dept_leader 越权创建上级部门用户
    ├── 表现：dept_leader 尝试为上级部门创建用户
    ├── 系统行为：API 校验目标 departmentId 的 path 是否以当前用户部门 path 为前缀
    └── 恢复路径：返回 403，用户联系管理员处理
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 邮箱唯一校验生效
- [ ] dept_leader 越权创建被拒
- [ ] 已补 `user:create` 权限码与角色映射（§4.6）
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-ORG-008 用户详情

**Story**：作为管理员/部门负责人，我需要查看用户的详细信息，包括部门、角色、参与项目、任务统计。

**优先级**：P0 · 见 §1.4 F-ORG-02　|　**依赖**：FR-ORG-006

**接口**
- `GET /api/v1/users/:id` — 含 department、userRoles、projectMembers、任务统计
- 权限码：`user:view`（§4.1）

**界面与交互 UI/UX**
- 入口：用户列表行点击
- 布局：用户信息头（头像/姓名/邮箱/部门/职位）+ 角色标签 + 参与项目列表 + 任务概览
- UI 验收：UI-AC1 角色标签正确着色；UI-AC2 项目列表正确显示

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 详情数据完整
- [ ] org-scope 过滤（不可查看无权限用户详情）
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-ORG-009 编辑用户信息与角色

**Story**：作为管理员/部门负责人，我需要编辑用户信息、调动部门、变更角色，以便维护人员数据。

**优先级**：P0 · 见 §1.4 F-ORG-02　|　**依赖**：§4.1、FR-ORG-008

**业务规则** ⭐
- 部门变更记录操作日志
- 角色变更通过 `roleIds` 全量替换（先删后插）
- dept_leader 仅能编辑本部门及下级用户

**接口**
- `PATCH /api/v1/users/:id`
- 权限码：`user:edit`（§4.1）
- 入参：`{ name?, phone?, position?, departmentId?, status?, roleIds[]? }`

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 部门变更记录操作日志
- [ ] dept_leader 越权编辑被拒
- [ ] 已补 `user:edit` 权限码（§4.6）
- [ ] §4.7 防幻觉自检通过

---

#### FR-ORG-010 停用用户（软删除）

**Story**：作为系统管理员，我需要停用离职用户（软删除），保留历史任务关联。

**优先级**：P0 · 见 §1.4 F-ORG-02　|　**依赖**：§4.1、FR-ORG-008

**Mental Model** ⭐
> "员工离职了，我停用他的账号。他不能再登录了，但他之前做的任务、项目记录都不能丢，方便后续审计。"

**业务规则** ⭐
- 将 status 设为 `disabled`，不物理删除
- 停用后不可登录（FR-AUTH-001 校验 status=active）
- 历史任务、项目关联保留
- v1.0 不自动重新分配未完成任务（需手动 reassign）

**接口**
- `DELETE /api/v1/users/:id`（实际是软删除 status=disabled）
- 权限码：`user:disable`（§4.1）

**验收标准 AC**
```gherkin
Scenario: 停用活跃用户
  Given 用户状态为 active
  When 管理员停用该用户
  Then 用户 status 变为 disabled
    And 该用户的历史任务关联保留

Scenario: 停用后尝试登录
  Given 用户 status 为 disabled
  When 用户尝试登录
  Then 返回 401 "账号已被停用"
```

**Failure Mode Tree**
```
失败场景：
├── 停用后未完成任务悬挂
│   ├── 表现：停用用户负责的 in_progress 任务无人处理
│   ├── 系统行为：v1.0 仅标记 disabled，不自动 reassign
│   └── 恢复路径：管理员手动 reassign 未完成任务（FR-TASK-014）
└── 误停用
    ├── 表现：管理员错误停用了活跃用户
    ├── 系统行为：status 改为 disabled，用户立即无法登录
    └── 恢复路径：管理员通过编辑接口将 status 改回 active
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 2 条 Gherkin Scenario → 2 个自动化测试
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] 软删除实现（status=disabled）
- [ ] 停用后登录返回 401
- [ ] 已补 `user:disable` 权限码（§4.6）
- [ ] §4.7 防幻觉自检通过

---

#### FR-ORG-011 角色列表

**Story**：作为系统管理员，我需要查看所有角色及其关联权限，以便了解权限分配全貌。

**优先级**：P0 · 见 §1.4 F-ORG-03　|　**依赖**：§4.1

**接口**
- `GET /api/v1/roles` — 角色列表，含 permissions 和 userCount
- 权限码：`role:manage`（§4.1，仅 system_admin）

**界面与交互 UI/UX**
- 入口：组织架构 → 角色权限配置页（`/roles`）
- 布局：角色卡片列表，每张卡片显示角色名 + 用户数 + 权限 checkbox 组
- UI 验收：UI-AC1 每角色显示关联用户数；UI-AC2 权限变更即时保存

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 权限缓存 Redis 60s TTL 生效
- [ ] 已补 `role:manage` 权限码（§4.6）
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-ORG-012 角色权限配置

**Story**：作为系统管理员，我需要为角色分配和调整权限码，以便控制各角色的功能访问范围。

**优先级**：P0 · 见 §1.4 F-ORG-03　|　**依赖**：FR-ORG-011

**业务规则** ⭐
- 全量替换：`PUT /api/v1/roles/:id/permissions` 传入完整 permissionIds 数组（先删后插）
- 变更后清除 Redis 权限缓存
- 仅 system_admin 可操作

**接口**
- `PUT /api/v1/roles/:id/permissions`
- 权限码：`role:manage`（§4.1）
- 入参：`{ permissionIds: string[] }`

**验收标准 AC**
```gherkin
Scenario: 为角色添加权限
  Given 角色 A 现有 3 个权限
  When 管理员提交 5 个权限 ID
  Then 角色 A 的权限变为新的 5 个（旧 3 个中未包含的自动移除）
    And Redis 权限缓存被清除
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 全量替换机制正确
- [ ] 权限缓存清除
- [ ] §4.7 防幻觉自检通过

---

#### FR-ORG-013 权限项列表

**Story**：作为前端表单，我需要获取全部可选权限项，以便在权限配置界面展示 checkbox 列表。

**优先级**：P0 · 见 §1.4 F-ORG-03　|　**依赖**：§4.1

**接口**
- `GET /api/v1/roles/permissions` — 全部权限项列表（22 项）
- 权限码：`role:manage`（§4.1）

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 返回完整 22 个权限码
- [ ] §4.7 防幻觉自检通过

---

### 7.3 项目管理（PROJ）

#### FR-PROJ-001 项目列表

**Story**：作为用户，我需要按状态/产品线/关键词筛选项目列表，以便找到我参与的项目。

**优先级**：P0 · 见 §1.4 F-PROJ-01　|　**依赖**：§4.2、FR-ORG-001

**Mental Model** ⭐
> "我打开项目列表，默认看到所有活跃项目。可以按产品线、状态筛选。已归档的项目默认不显示，但我可以切换去看。"

**业务规则** ⭐
- 默认排除 `archived` 状态的项目
- 支持 `?status=&productLineId=&search=`
- 按 org-scope 过滤（leader 见本部门+下级项目）

**接口**
- `GET /api/v1/projects?page=&pageSize=&status=&productLineId=&search=`
- 权限码：`project:view`（§4.1）
- org-scope：叠加 `buildOrgScopeFilter`（§4.2）

**验收标准 AC**
```gherkin
Scenario: 默认项目列表
  Given 存在 active、archived、completed 项目
  When 请求项目列表（无筛选）
  Then 默认返回 active 和 completed 项目
    And 不包含 archived 项目

Scenario: 按产品线筛选
  Given 产品线 A 有 3 个项目，产品线 B 有 2 个
  When 筛选 ?productLineId=A
  Then 仅返回产品线 A 的 3 个项目
```

**界面与交互 UI/UX**
- 入口：侧边栏 → 项目（`/projects`）
- 布局：筛选栏 + 项目卡片网格（响应式 1/2/3 列）
- 组件：ProjectCard（名称/leader/产品线标签/成员数/任务数/状态徽章）
- **列表列**（卡片模式）

  | 元素 | 对应字段 | 说明 |
  | --- | --- | --- |
  | 项目名 | name | 主标题 |
  | 状态徽章 | status | §6.4 ProjectStatus 着色 |
  | 产品线标签 | productLine.name | 可点击筛选 |
  | 成员数 | _count.members | — |
  | 任务数 | _count.tasks | — |
  | 起止日期 | startDate / endDate | 格式 YYYY-MM-DD |

- 状态：空（"暂无项目，点击创建第一个项目"→ 引导创建按钮）/ 加载（骨架卡片）
- UI 验收：UI-AC1 默认隐藏 archived 项目；UI-AC2 筛选栏正确联动；UI-AC3 卡片响应式排列

**Failure Mode Tree**
```
失败场景：
├── 筛选条件无匹配
│   ├── 表现：用户设置苛刻筛选条件后列表为空
│   ├── 系统行为：返回空列表 + 显示 "未找到匹配项目"
│   └── 恢复路径：用户清除筛选条件
└── 大量项目（>100）
    ├── 表现：首次加载慢，卡片渲染多
    ├── 系统行为：分页 20 条/页限制单次数据量
    └── 恢复路径：用户使用搜索或筛选缩小范围
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 2 条 Gherkin Scenario → 2 个自动化测试
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] 筛选 + 分页正确
- [ ] 列表查询已叠 org-scope filter（§4.2）
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-PROJ-002 创建项目

**Story**：作为组织成员，我可以发起创建项目；普通成员创建需直属领导审批通过后才立项，管理人员创建则直接立项并通知项目负责人。

**优先级**：P0 · 见 §1.4 F-PROJ-01 / F-PROJ-04　|　**依赖**：§4.1、§4.2、FR-PROJ-001、FR-ORG-001（审批人=部门 leader）

**Mental Model** ⭐
> "我点新建项目，填名称、描述、产品线、起止日期，并指定项目负责人（不填则我自己当负责人）。提交后：我是管理人员就直接立项、通知负责人；我是普通成员则进入待审批，我所在部门的负责人审批通过后才立项。"

**业务规则** ⭐
- **全员可发起创建**（`project:create` 含 member）；成员必须归属部门（§6.1 `User.departmentId` 必填）
- 入参 `ownerId`：项目负责人（不传则默认创建人）；该用户成为项目**唯一 owner**
- **member 发起** → 项目 status=`pending_approval`，通知创建人所属部门的 dept_leader 审批（FR-PROJ-013）；此时项目**不可创建任务、不进入活跃列表**
- **管理人员发起**（dept_leader / project_owner / team_leader）→ status=`active`，直接立项
- 立项成功（active）→ 通知项目负责人（`project_created` 类型）
- 初始成员 memberIds 默认 role=member；ownerId 对应用户为 owner

**接口**
- `POST /api/v1/projects` · 权限码 `project:create`（全员）
- Request/Response body 详见 [API 文档 §3.1](../specs/2026-06-16-workbit-api-design.md)：member 创建 → `status=pending_approval`（待审批），leader 创建 → `status=active`（直接立项）

**验收标准 AC**
```gherkin
Scenario: 管理人员创建直接立项
  Given 当前用户为 dept_leader
  When 创建项目 name="新产品" ownerId=U1
  Then 项目 status=active
    And U1 成为项目唯一 owner
    And 通知 U1（project_created）

Scenario: 普通成员创建待审批
  Given 当前用户为 member 且归属部门 leader=L1
  When 创建项目 name="新产品" ownerId=U1
  Then 项目 status=pending_approval
    And 通知 L1（project_approval_request）
    And 项目不可创建任务（未立项）

Scenario: ownerId 默认创建人
  Given 当前用户为 U1（leader 级）且未传 ownerId
  When 创建项目
  Then U1 自动成为 owner

Scenario: 空名称创建失败
  Given 当前用户有 project:create 权限
  When 创建项目 name=""
  Then 返回 400 "name is required"
```

**界面与交互 UI/UX**
- 入口：项目列表顶部 "+ 新建项目" 按钮 → `/projects/new`
- 布局：新建项目表单页（max-w-2xl 居中）
- **表单字段**

  | 字段名 | 标签 | 组件类型 | 必填 | 约束/校验 | 默认值 | 可编辑 |
  | --- | --- | --- | --- | --- | --- | --- |
  | name | 项目名称 | input | 是 | 1-100 字符 | — | 是 |
  | description | 描述 | textarea | 否 | max=2000 | — | 是 |
  | productLineId | 产品线 | select | 否 | — | — | 是 |
  | startDate | 开始日期 | date | 否 | ≤ endDate | — | 是 |
  | endDate | 结束日期 | date | 否 | ≥ startDate | — | 是 |
  | ownerId | 项目负责人 | select | 否 | 用户存在且 active | 当前用户 | 是 |
  | memberIds | 初始成员 | select(multi) | 否 | 用户存在且 active（跨部门可选） | — | 是 |

- 状态：member 提交后显示 "已提交审批，等待 部门负责人 审批"；leader 提交后跳转项目详情
- 文案：按钮 "创建项目"；member 场景提示 "普通成员创建的项目需部门负责人审批"
- UI 验收：UI-AC1 表单校验完整；UI-AC2 member 提交后显示审批中状态；UI-AC3 leader 提交后直接立项并提示已通知负责人

**Failure Mode Tree**
```
失败场景：
├── 初始成员 / owner 包含非活跃用户
│   ├── 表现：选了已停用用户
│   ├── 系统行为：API 校验 status=active，不满足返回 400
│   └── 恢复路径：移除 / 更换后重新提交
├── member 审批被驳回
│   ├── 表现：dept_leader 驳回项目创建申请
│   ├── 系统行为：项目 status=rejected，通知创建人；项目不立项
│   └── 恢复路径：创建人修改后重新发起（新申请）
└── 审批人离职 / 部门变更
    ├── 表现：member 的 dept_leader 已 disabled 或调动
    ├── 系统行为：沿部门树向上回溯找有效 leader；均无则由 system_admin 审批
    └── 恢复路径：管理员指定新审批人或直接审批
```

**⚠️ 风险标记**：member 创建走审批流，`pending_approval` 项目不计入活跃项目统计；审批人 = 创建人所在部门的 dept_leader（依赖成员必属部门）

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 4 条 Gherkin Scenario → 4 个自动化测试
- [ ] Failure Mode 3 个分支全部覆盖
- [ ] member 创建→pending_approval、leader 创建→active 分支正确
- [ ] ownerId 唯一 owner 生效
- [ ] 立项通知 owner（project_created）、审批通知 leader（project_approval_request）
- [ ] 已补 `project:create` 全员权限映射（§4.6）
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-PROJ-003 项目详情

**Story**：作为项目成员，我需要查看项目的完整信息（基本属性 + 成员 + 审核人配置 + 任务统计）。

**优先级**：P0 · 见 §1.4 F-PROJ-01　|　**依赖**：FR-PROJ-001

**Mental Model** ⭐
> "点进一个项目，顶部是项目的基本信息，下面有 Tab 切换：看板（拖拽管理任务）、统计（进度和工时）、设置（成员和审核人）。我是 owner 就能看到设置 Tab，member 就看不到。"

**接口**
- `GET /api/v1/projects/:id` — 含 leader/productLine/members/reviewerConfigs/_count
- 权限码：不需要显式权限码——项目成员 + 上级可见（org-scope 控制）。

**界面与交互 UI/UX**
- 入口：项目卡片点击 → `/projects/[id]`
- 布局：顶部项目信息头（名称/状态/产品线/日期/leader）+ Tab 栏（看板/统计/设置）+ 内容区
- 组件：项目信息卡片 + Tab 切换
- 状态：加载（骨架屏）/ 无权限（403 页面）/ 不存在（404 页面）
- 交互：Tab 切换无页面刷新（客户端路由）
- UI 验收：UI-AC1 owner 看到设置 Tab，member 不可见；UI-AC2 项目信息完整

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 详情数据完整（leader/members/reviewerConfigs/_count）
- [ ] 权限驱动 UI（owner 见设置 Tab）
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-PROJ-004 编辑项目

**Story**：作为项目 owner/manager，我需要编辑项目基本信息和产品线。

**优先级**：P0 · 见 §1.4 F-PROJ-01　|　**依赖**：§4.1、FR-PROJ-003

**业务规则** ⭐
- 仅 owner/manager/admin 可编辑
- 不可通过编辑接口修改 status（归档/恢复走专用接口）

**接口**
- `PATCH /api/v1/projects/:id`
- 权限码：`project:edit`（§4.1）
- 入参：`{ name?, description?, productLineId?, startDate?, endDate? }`

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] owner/manager/admin 门禁正确
- [ ] 不可修改 status
- [ ] 已补 `project:edit` 权限码（§4.6）
- [ ] §4.7 防幻觉自检通过

---

#### FR-PROJ-005 归档项目

**Story**：作为项目 owner/管理员，我需要归档已完成项目，使其不显示在默认列表中。

**优先级**：P0 · 见 §1.4 F-PROJ-01　|　**依赖**：§4.1、FR-PROJ-004

**Mental Model** ⭐
> "项目做完了，我点归档。它就从默认列表里消失了，但数据都在，以后想查还能搜到。归档不等于删除，有未完成任务时系统应该提醒我但不拦我。"

**业务规则** ⭐
- 归档为 status 改为 `archived`（软删除），不物理删除
- 归档后不可新增任务
- 有未完成任务时不阻塞，仅提示确认
- 仅 owner/admin 可归档

**接口**
- `DELETE /api/v1/projects/:id`（实际是归档 status=archived）
- 权限码：`project:archive`（§4.1）

**验收标准 AC**
```gherkin
Scenario: 归档项目
  Given 项目 status=active 且当前用户为 owner
  When 归档该项目
  Then 项目 status 变为 archived
    And 默认项目列表不再显示

Scenario: 非 owner 归档被拒
  Given 项目 member（非 owner）尝试归档
  When 调用归档接口
  Then 返回 403
```

**Failure Mode Tree**
```
失败场景：
├── 归档有未完成任务的项目
│   ├── 表现：项目有 5 个 in_progress 任务时被归档
│   ├── 系统行为：允许归档，前端提示 "该项目有 5 个未完成任务，归档后这些任务仍可访问"
│   └── 恢复路径：恢复项目后任务可继续流转
└── 已归档项目被错误关联新任务
    ├── 表现：API 收到对 archived 项目创建任务的请求
    ├── 系统行为：创建任务时校验 project.status=active，不满足返回 400
    └── 恢复路径：恢复项目后重新创建任务
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 2 条 Gherkin Scenario → 2 个自动化测试
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] 软归档实现
- [ ] 已补 `project:archive` 权限码（§4.6）
- [ ] §4.7 防幻觉自检通过

---

#### FR-PROJ-006 恢复归档项目

**Story**：作为项目 owner/管理员，我需要将已归档项目恢复为活跃状态。

**优先级**：P0 · 见 §1.4 F-PROJ-01　|　**依赖**：FR-PROJ-005

**业务规则** ⭐
- 仅 `archived` → `active`
- 非 archived 状态返回 400

**接口**
- `POST /api/v1/projects/:id/restore`
- 权限码：`project:archive`（§4.1）

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 状态校验（非 archived 不可恢复）
- [ ] §4.7 防幻觉自检通过

---

#### FR-PROJ-007~010 项目成员管理

**FR-PROJ-007** `GET /api/v1/projects/:id/members` — 成员列表
**FR-PROJ-008** `POST /api/v1/projects/:id/members` — 添加成员（仅 owner/manager/admin）
**FR-PROJ-009** `PATCH /api/v1/projects/:id/members/:userId` — 修改成员角色（仅 owner/admin）
**FR-PROJ-010** `DELETE /api/v1/projects/:id/members/:userId` — 移除成员（仅 owner/manager/admin）

**关键业务规则** ⭐
- **owner 跨部门邀请**：项目负责人(owner)添加成员**不受 org-scope / canAssignTo 限制**，可从全公司任意部门选人加入项目（项目权限优先于组织数据权限）
- 添加成员时校验用户存在且 active，新成员默认 role=member；**触发通知被加成员**（`project_member_added` 类型，站内 + 飞书按偏好）
- **owner 唯一**：每个项目仅 1 个 owner；不可直接移除 owner（需先通过 FR-PROJ-014 转让负责人）
- 成员操作记录操作日志

**验收标准 AC**
```gherkin
Scenario: owner 跨部门邀请成员
  Given 项目 owner=U1（技术部），目标用户 U2（市场部，跨部门）
  When U1 添加 U2 为项目成员
  Then U2 加入成功（不受 org-scope 限制）
    And 通知 U2（project_member_added）

Scenario: 移除 owner 被拒（需先转让）
  Given 项目 owner=U1（唯一 owner）
  When 尝试移除 U1
  Then 返回 400 "请先通过负责人变更（FR-PROJ-014）转让项目"
```

**Failure Mode Tree**
```
失败场景：
├── 并发移除同一成员
│   ├── 表现：两个管理员同时移除同一用户
│   ├── 系统行为：第一个成功，第二个返回 404
│   └── 恢复路径：重新添加
└── 被邀请人已停用
    ├── 表现：owner 添加 disabled 用户
    ├── 系统行为：校验 status=active 失败返回 400
    └── 恢复路径：启用该用户后重新邀请
```

**完成判定 DoD**：typecheck/lint 通过；AC 通过；跨部门邀请不受 org-scope；添加成员触发通知；§4.7 防幻觉自检通过。

---

#### FR-PROJ-011~012 审核人配置

**FR-PROJ-011** `GET /api/v1/projects/:id/reviewers` — 审核人配置列表
**FR-PROJ-012** `PUT /api/v1/projects/:id/reviewers` — 全量替换审核人配置（仅 owner/admin）

**关键业务规则** ⭐
- **默认审核人 = 项目负责人(owner)**（§4.2 `resolveReviewer`）：owner 是项目所有审核事项的**终审人**，无论任务创建人/负责人在组织架构中的职级高低（法人、上级领导均不可绕过 owner 终审）
- FR-PROJ-012 可配置项目级**代审人**覆盖（owner 授权某人代为审核），但**终审权仍归 owner**，代审记录挂入 owner 终审链
- v1.0 单级审核（reviewer=owner 或代审人）；多级审核（直属 leader 初审 + owner 终审）留 v1.x（§0 Q8）
- 全量替换（先删后插）

**验收标准 AC**
```gherkin
Scenario: 默认审核人为项目负责人
  Given 项目 owner=U1，未配置代审人
  When 项目内任务提交审核
  Then reviewerId = U1（owner 终审）

Scenario: 配置代审人覆盖
  Given 项目 owner=U1，配置代审人=U2
  When 任务提交审核
  Then reviewerId = U2（代审），但终审权归 U1

Scenario: owner 职级低于任务创建人仍由 owner 审
  Given 任务创建人为公司法人（职级最高），项目 owner=U1
  When 任务提交审核
  Then reviewerId = U1（项目 owner 终审，不因创建人职级而改变）
```

**完成判定 DoD**：typecheck/lint 通过；AC 通过；resolveReviewer 默认 owner 终审、代审人覆盖逻辑正确；§4.7 防幻觉自检通过。

---

#### FR-PROJ-013 项目创建审批

**Story**：作为部门负责人，我需要审批普通成员发起的项目创建申请，通过后项目才立项。

**优先级**：P0 · 见 §1.4 F-PROJ-04　|　**依赖**：FR-PROJ-002、§4.2

**Mental Model** ⭐
> "下属提交了一个新项目申请，我在通知里看到，点进去看详情：通过就立项、通知负责人；驳回就写个理由打回。不通过的项目不会出现在列表里捣乱。"

**业务规则** ⭐
- 审批人 = 申请人（member）所属部门的 dept_leader；该 leader 离职则沿部门树向上回溯，均无则 system_admin
- 通过：项目 status `pending_approval` → `active`，立项，通知项目负责人（`project_created`）
- 驳回：项目 status `pending_approval` → `rejected`，通知创建人（`project_approval_result`），项目不立项
- 仅 `pending_approval` 状态可审批；`rejected` 项目不可恢复（需重新发起）
- 审批操作记录操作日志

**接口**
- `POST /api/v1/projects/:id/approve`（dept_leader / system_admin）→ status=active
- `POST /api/v1/projects/:id/reject`（dept_leader / system_admin，body: `{ reason }`）→ status=rejected
- 权限：审批人为该 member 的直属 leader（运行时校验，非固定权限码）

**验收标准 AC**
```gherkin
Scenario: 审批通过立项
  Given 项目 status=pending_approval，申请人 member 归属 leader=L1
  When L1 审批通过
  Then 项目 status=active
    And 通知项目负责人（project_created）

Scenario: 审批驳回
  Given 项目 status=pending_approval
  When L1 驳回并填写 reason="与现有项目重复"
  Then 项目 status=rejected
    And 通知申请人（project_approval_result）

Scenario: 非直属 leader 审批被拒
  Given 项目申请人为部门 A 的 member，审批人 L2 属部门 B（非直属）
  When L2 尝试审批
  Then 返回 403 "非申请人直属领导，无权审批"
```

**⚠️ 风险标记**：审批人是创建人所属部门的 dept_leader（依赖成员必属部门）；pending_approval/rejected 项目不计入活跃统计

**完成判定 DoD**：typecheck/lint 通过；3 条 AC 通过；审批人=直属 leader 校验；状态流转正确；通知触发；§4.7 防幻觉自检通过。

---

#### FR-PROJ-014 项目负责人变更（转让）

**Story**：作为项目负责人，我可以将项目转让给他人，转让后项目权限一并转移。

**优先级**：P0 · 见 §1.4 F-PROJ-05　|　**依赖**：FR-PROJ-007~010

**Mental Model** ⭐
> "我要把项目交给别人负责。指定新负责人后，他就成了 owner，我自动降为 manager。项目的审核权、管理权都跟着转移给他。"

**业务规则** ⭐
- 操作人：当前 owner 或 dept_leader / system_admin
- 变更 = 新 owner 加入（或升级）为 owner，旧 owner 降级为 manager
- **权限转移**：项目所有权限随 owner 角色转移到新 owner（ProjectMemberRole），旧 owner 保留 manager 权限
- 新 owner 必须存在且 active；变更后保持项目内 owner **唯一**
- 变更后通知新旧 owner；记录操作日志

**接口**
- `PUT /api/v1/projects/:id/owner`（body: `{ newOwnerId }`）
- 权限：当前 owner 或 dept_leader / system_admin

**验收标准 AC**
```gherkin
Scenario: 转让负责人
  Given 项目 owner=U1
  When U1 变更负责人为 U2
  Then 项目 owner 变为 U2（唯一）
    And U1 降为 manager
    And 项目权限（审核终审权、管理权）转移给 U2
    And 通知 U1、U2

Scenario: 非 owner 转让被拒
  Given 项目 member（非 owner）尝试转让
  When 调用变更接口
  Then 返回 403
```

**完成判定 DoD**：typecheck/lint 通过；AC 通过；权限随 owner 角色转移；唯一 owner 约束；通知触发；§4.7 防幻觉自检通过。

---

#### FR-PROJ-015 项目健康度

**Story**：作为项目负责人/管理者，我需要查看项目进度、资源负载和逾期风险，以便决策是否增投资源或预警。

**优先级**：P1 · 见 §1.4 F-PROJ-06（v1.1）　|　**依赖**：FR-PROJ-003、FR-TASK-001

**Mental Model** ⭐
> "项目详情里有健康度卡片：进度条显示完成率，资源栏显示成员负载，风险标签提示是否有逾期任务。一眼看出项目健康不健康。"

**业务规则** ⭐
- **进度**：完成率 = completed / (total - cancelled)，与 §7.7 ANALYTICS 完成率口径一致
- **资源负载**：项目成员各自进行中任务数 / 预估工时合计，标识高负载成员
- **逾期风险**：基于 `project.endDate` 和未完成任务 `dueDate`——临近（≤3 天）/ 已超期，打标签
- 项目状态机（§8）联动：状态直观反映所处阶段

**接口**
- `GET /api/v1/projects/:id/health` → `{ progressRate, memberLoads[], riskLevel, overdueTasks }`
- 权限码：`project:view`

**验收标准 AC**
```gherkin
Scenario: 进度计算
  Given 项目 10 任务：5 completed、2 cancelled、3 in_progress
  When 查询健康度
  Then progressRate = 5/(10-2) = 62.5%

Scenario: 逾期风险标识
  Given 项目 endDate=今天，且有 2 个未完成任务
  When 查询健康度
  Then riskLevel = overdue（已逾期）
```

**完成判定 DoD**：typecheck/lint 通过；AC 通过；进度/资源/逾期计算正确；org-scope 过滤；UI 健康度卡片；§4.7 防幻觉自检通过。

---

### 7.4 任务管理（TASK）—— 核心模块

#### FR-TASK-001 任务列表

**Story**：作为用户，我需要按项目/状态/负责人/优先级/关键词筛选全局任务列表，以便找到我关心的任务。

**优先级**：P0 · 见 §1.4 F-TASK-01　|　**依赖**：§4.2、FR-PROJ-001

**Mental Model** ⭐
> "我可以从侧边栏进全局任务列表，看到我权限范围内的所有任务。支持按项目、状态、负责人、优先级筛选，也可以直接搜关键词。"

**业务规则** ⭐
- 支持筛选：projectId、status、assigneeId、priority、search
- 按 org-scope 过滤（leader 见下级任务，member 仅见自己相关）
- 支持 `?fields=` 轻量返回（看板场景）
- 默认按 `sortOrder asc + createdAt desc`

**接口**
- `GET /api/v1/tasks?page=&pageSize=&projectId=&status=&assigneeId=&priority=&search=&fields=`
- 权限码：`task:view`（§4.1）
- org-scope：叠加 `buildTaskScopeFilter`（§4.2）

**界面与交互 UI/UX**
- 入口：侧边栏 → 任务 → `/tasks`
- 布局：筛选栏 + 表格/卡片列表 + 分页
- **列表列**

  | 列名 | 对应字段 | 排序 | 可筛选 | 宽度 | 说明 |
  | --- | --- | --- | --- | --- | --- |
  | 标题 | title | 是 | 否 | auto | 主列，可点击跳详情 |
  | 项目 | project.name | 否 | 是(下拉) | 150px | — |
  | 状态 | status | 是 | 是(多选枚举) | 110px | §6.4 TaskStatus 着色 |
  | 优先级 | priority | 是 | 是(枚举) | 90px | §6.4 TaskPriority 着色 |
  | 负责人 | assignee.name | 否 | 是(搜索) | 120px | — |
  | 截止日期 | dueDate | 是 | 否 | 120px | 逾期红色高亮 |
  
- 状态：空（"暂无任务"）/ 加载（骨架屏）/ 错误
- UI 验收：UI-AC1 筛选条件联动正确；UI-AC2 org-scope 数据隔离正确；UI-AC3 逾期任务红色标注

**Failure Mode Tree**
```
失败场景：
├── 跨项目筛选 + org-scope 叠加导致查询慢
│   ├── 表现：leader 查询所有下级部门任务时扫描大量行
│   ├── 系统行为：数据库索引覆盖 projectId/status/assigneeId；分页限制 20 条/页
│   └── 恢复路径：按项目缩小筛选范围
└── 搜索结果为空
    ├── 表现：关键词无匹配
    ├── 系统行为：返回空列表 + "未找到匹配任务"
    └── 恢复路径：用户调整搜索关键词
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 筛选 + 分页 + scope filter 正确
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-TASK-002 创建任务

**Story**：作为项目成员，我需要创建任务（可指定负责人），将其加入项目任务列表。

**优先级**：P0 · 见 §1.4 F-TASK-01　|　**依赖**：§4.1、§4.2、FR-TASK-001

**Mental Model** ⭐
> "我在项目里点新建任务，填标题、描述、优先级。如果知道谁来负责就指定，不知道就先空着让任务进'未排期'池。指定了负责人系统自动找审核人——项目有专门配置的审核人就优先用，没有就按组织架构往上找 leader。"

**业务规则** ⭐
- **创建人**：组织架构全员（`task:create`），必须是项目成员
- **审批（FR-TASK-021）**：项目 **owner 创建 → 直接** `unplanned`（无 assignee）/ `pending`（有 assignee）；**非 owner 创建 → `pending_approval`**，通知 owner 审核 → 通过转 `unplanned`/`pending`、驳回转 `cancelled`
- 指定 assigneeId 时调用 `canAssignTo` 校验跨部门指派合法性；非 owner 指派也触发审批（统一 owner 审核，见 FR-TASK-006）
- 新建任务 sortOrder = 同列最大 sortOrder + 1000
- 指定 assignee 时 reviewerId = 项目 owner（§4.2 终审）
- 创建时可关联多项目 `linkedProjectIds`（主项目 = projectId，FR-TASK-024）、打标签 `tagIds`（FR-TASK-025）

**接口**
- `POST /api/v1/tasks` · 权限码 `task:create`（全员）
- Request/Response body 详见 [API 文档 §4.1](../specs/2026-06-16-workbit-api-design.md)：owner 创建 → `unplanned`/`pending`，非 owner 创建 → `pending_approval`

**验收标准 AC**
```gherkin
Scenario: 创建不指定负责人的任务
  Given 当前用户为项目成员
  When 创建任务 title="需求文档" 不指定 assigneeId
  Then 任务状态为 unplanned
    And sortOrder 自动递增

Scenario: 创建并指定负责人
  Given 当前用户有 task:assign 权限
    And assignee 为合法下级
  When 创建任务 title="修复 BUG" assigneeId=U
  Then 任务状态为 pending
    And reviewerId 自动解析（项目覆盖优先 → 组织回溯）

Scenario: 越权指派被拒
  Given 当前用户无 task:assign 权限
  When 创建任务并指定 assigneeId=非下级用户
  Then 返回 403 "Cannot assign to this user"

Scenario: 非项目成员创建被拒
  Given 当前用户非项目成员
  When 尝试在该项目中创建任务
  Then 返回 400 "Not a project member"

Scenario: 非 owner 创建待审核
  Given 当前用户为项目 member（非 owner）
  When 创建任务 title="需求文档"
  Then 任务 status=pending_approval
    And 通知项目 owner 审核（FR-TASK-021）
    And owner 审核通过后转 unplanned

Scenario: owner 创建免审
  Given 当前用户为项目 owner
  When 创建任务 title="需求文档" 不指定 assigneeId
  Then 任务 status=unplanned（直接生效，无需审核）
```

**界面与交互 UI/UX**
- 入口：项目看板列顶部 "+" / 全局顶部 "+ 新建任务"
- 布局：Modal 或侧边抽屉
- **表单字段**

  | 字段名 | 标签 | 组件类型 | 必填 | 约束/校验 | 默认值 | 可编辑 |
  | --- | --- | --- | --- | --- | --- | --- |
  | projectId | 所属项目 | select | 是 | 用户参与的项目 | — | 创建时 |
  | title | 任务标题 | input | 是 | 1-200 字符 | — | 是 |
  | description | 描述 | textarea | 否 | max=5000 | — | 是 |
  | priority | 优先级 | select | 否 | §6.4 TaskPriority | medium | 是 |
  | assigneeId | 负责人 | combobox | 否 | 可搜索项目成员 | — | 是 |
  | dueDate | 截止日期 | date | 否 | ≥ 今天 | — | 是 |
  | estimatedHours | 预估工时 | number | 否 | min=0.1, step=0.5 | — | 是 |
  | parentTaskId | 父任务 | select | 否 | 同项目任务 | — | 是 |

- 状态：加载 / 校验错误（行内红字）
- 交互：负责人选择支持搜索（combobox 模式）
- 文案：按钮 "创建任务"
- UI 验收：UI-AC1 负责人选择支持搜索；UI-AC2 越权指派时错误提示阻止提交；UI-AC3 非项目成员不可见创建入口

**Failure Mode Tree**
```
失败场景：
├── 并发创建导致 sortOrder 冲突
│   ├── 表现：两人同时在同一项目列创建任务
│   ├── 系统行为：各自取当前 max(sortOrder)+1000，大概率不同值；小概率同值 -> 按 createdAt 二级排序
│   └── 恢复路径：拖动调整排序（FR-TASK-015）
├── 审核人解析失败（assignee 部门无 leader）
│   ├── 表现：指定了 assignee 但找不到审核人
│   ├── 系统行为：API 返回 400 "No reviewer found for this assignee"
│   └── 恢复路径：管理员为该部门指派 leader，或项目 owner 配置项目级审核人
└── 重复提交（快速双击）
    ├── 表现：用户快速双击创建按钮
    ├── 系统行为：前端按钮在首次点击后 disabled + loading；后端无幂等保护，可能创建两个任务
    └── 恢复路径：用户手动删除重复任务（FR-TASK-005）
```

**⚠️ 风险标记**：canAssignTo 校验必须生效；reviewerId 解析链路为关键路径

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 4 条 Gherkin Scenario → 4 个自动化测试
- [ ] Failure Mode 3 个分支全部覆盖
- [ ] canAssignTo 校验生效
- [ ] resolveReviewer 自动解析正确
- [ ] 已补 `task:create` 权限码（§4.6）
- [ ] UI 9 态已实现
- [ ] 越权用例已纳入 §11.3
- [ ] §4.7 防幻觉自检通过

---

#### FR-TASK-003 任务详情

**Story**：作为任务相关人员，我需要查看任务的完整信息（属性、子任务、协作人、审核记录）。

**优先级**：P0 · 见 §1.4 F-TASK-01　|　**依赖**：FR-TASK-001

**Mental Model** ⭐
> "点开任务卡片，左边看到所有字段信息，右边是操作区——根据当前状态显示不同的操作按钮。往下看有子任务列表、协作人、审核历史。"

**接口**
- `GET /api/v1/tasks/:id` — 含 assignee/creator/reviewer/project/childTasks/collaborators/reviews
- 权限码：`task:view`（§4.1）

**界面与交互 UI/UX**
- 入口：任务列表行点击 / 看板卡片点击 → `/tasks/[id]`
- 布局：左侧信息区（属性列表）+ 右侧操作栏（状态流转按钮）+ 底部（子任务/协作人/审核记录 Tab）
- 组件：信息字段列表 + 操作按钮组（根据当前状态动态显示）+ 子任务列表 + 审核记录时间线
- 状态：加载（骨架屏）/ 无权限（403）/ 不存在（404）
- 交互：操作按钮仅在合法状态下可见；审核记录时间线从上到下展示
- UI 验收：UI-AC1 所有字段正确展示；UI-AC2 操作按钮根据状态动态显示；UI-AC3 子任务列表可展开

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 详情数据完整（所有关联实体）
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-TASK-004 编辑任务

**Story**：作为任务负责人/上级，我需要编辑任务的标题、描述、优先级、截止日期等信息。

**优先级**：P0 · 见 §1.4 F-TASK-01　|　**依赖**：FR-TASK-003

**Mental Model** ⭐
> "我在任务详情页点编辑，可以改标题、描述、优先级、截止日期、工时预估。但不能改所属项目——那等于把任务搬到另一个项目了。"

**业务规则** ⭐
- projectId / parentTaskId / assigneeId 不可通过编辑接口修改
- assignee 变更走专用 reassign 接口（FR-TASK-014）
- 仅负责人/上级/admin 可编辑

**接口**
- `PATCH /api/v1/tasks/:id`
- 权限码：`task:edit`（§4.1）
- 入参：`{ title?, description?, priority?, dueDate?, estimatedHours?, actualHours?, startDate? }`

**验收标准 AC**
```gherkin
Scenario: 编辑自己的任务
  Given 当前用户为任务负责人
  When 修改 title 和 priority
  Then 修改成功

Scenario: 尝试修改 projectId 被忽略
  Given 当前用户为任务负责人
  When PATCH 请求中包含 projectId=newValue
  Then projectId 保持不变（API 不接受该字段）

Scenario: 非负责人编辑被拒
  Given 当前用户非任务负责人且非上级
  When 尝试编辑任务
  Then 返回 403
```

**界面与交互 UI/UX**
- 入口：任务详情页 → 「编辑」按钮
- 布局：Modal 或内联编辑表单
- **表单字段**（同 FR-TASK-002 创建表单，去除 projectId/assigneeId/parentTaskId）
- UI 验收：UI-AC1 不可编辑字段（projectId）灰显或隐藏；UI-AC2 保存成功后详情自动刷新

**Failure Mode Tree**
```
失败场景：
├── 并发编辑冲突
│   ├── 表现：两人同时编辑同一任务
│   ├── 系统行为：后提交者覆盖先提交者的更改（last-write-wins）
│   └── 恢复路径：v1.0 无乐观锁保护编辑接口；v1.1 引入 updatedAt 版本校验
└── 编辑已完成/已取消任务
    ├── 表现：用户尝试编辑终态任务
    ├── 系统行为：v1.0 不限制终态编辑（允许修正归档数据）
    └── 恢复路径：审核者酌情操作
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 3 条 Gherkin Scenario → 3 个自动化测试
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] API 正确拒收 projectId/assigneeId
- [ ] 已补 `task:edit` 权限码（§4.6）
- [ ] §4.7 防幻觉自检通过

---

#### FR-TASK-005 删除任务

**Story**：作为任务负责人/上级，我需要删除不再需要的任务。

**优先级**：P0 · 见 §1.4 F-TASK-01　|　**依赖**：§4.1、FR-TASK-002

**Mental Model** ⭐
> "任务创建错了或者不需要了，我点删除。但系统应该拦着我不让我删正在进行或已审核的任务——那些是工作记录不能丢。删之前弹个确认框。"

**业务规则** ⭐
- 仅 `unplanned` / `pending` / `cancelled` 状态可删除
- 有子任务时需先删除子任务
- `in_progress` / `in_review` / `completed` / `rejected` 不可删除（返回 409）
- 仅任务负责人/上级/admin 可删除

**接口**
- `DELETE /api/v1/tasks/:id`
- 权限码：`task:delete`（§4.1）
- 错误：409 "Cannot delete task in current status"

**验收标准 AC**
```gherkin
Scenario: 删除 unplanned 任务
  Given 任务状态为 unplanned 且当前用户为负责人
  When 删除该任务
  Then 删除成功

Scenario: 删除 in_progress 任务被拒
  Given 任务状态为 in_progress
  When 尝试删除
  Then 返回 409 "Cannot delete task in current status"

Scenario: 有子任务时删除被拒
  Given 任务有 1 个未删除的子任务
  When 尝试删除父任务
  Then 返回 400 "请先删除子任务"
```

**界面与交互 UI/UX**
- 入口：任务详情页 → 「删除」按钮（危险按钮样式或仅在下拉菜单中）
- 交互：点击后弹出二次确认 Modal "确定删除该任务？此操作不可撤销。"
- UI 验收：UI-AC1 仅在允许删除的状态下显示删除按钮；UI-AC2 二次确认 Modal 正确触发

**⚠️ 风险标记**：删除不可逆；子任务阻塞校验必须生效

**Failure Mode Tree**
```
失败场景：
├── 误删任务
│   ├── 表现：用户未注意二次确认直接确认删除
│   ├── 系统行为：物理删除，不可恢复
│   └── 恢复路径：v1.0 无回收站，从数据库备份恢复
└── 删除后关联数据悬挂
    ├── 表现：协作人、审核记录等关联数据的 taskId 失效
    ├── 系统行为：TaskCollaborator/TaskReview 随 Task 级联删除（CASCADE）
    └── 恢复路径：无需恢复——关联数据与任务一同清除
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 3 条 Gherkin Scenario → 3 个自动化测试
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] 状态校验（非允许状态返回 409）
- [ ] 子任务阻塞校验
- [ ] 已补 `task:delete` 权限码（§4.6）
- [ ] §4.7 防幻觉自检通过

---

#### FR-TASK-006~014 状态机流转（8 态，核心闭环）

> 所有流转使用乐观锁 `WHERE id=? AND status=?`，冲突返回 409。终态 `completed` / `cancelled` 不可逆。所有状态变更必须经过 task-machine 统一收口校验。

**流转总览表**

| FR | 操作 | 转换 | 操作者 | 必填 | API | 权限码 |
| --- | --- | --- | --- | --- | --- | --- |
| FR-TASK-006 | 分配 assign | unplanned→pending | 组长/上级/admin | — | `POST /tasks/:id/assign` | `task:assign` |
| FR-TASK-007 | 认领 claim | unplanned→pending | 项目成员本人 | — | `POST /tasks/:id/claim` | — |
| FR-TASK-008 | 执行 start | pending→in_progress | 任务负责人 | — | `POST /tasks/:id/start` | — |
| FR-TASK-009 | 提交 submit | in_progress→in_review | 任务负责人 | **actualHours** | `POST /tasks/:id/submit` | — |
| FR-TASK-010 | 通过 approve | in_review→completed | 审核人/admin | — | `POST /tasks/:id/approve` | `task:review` |
| FR-TASK-011 | 驳回 reject | in_review→rejected | 审核人/admin | **comment** | `POST /tasks/:id/reject` | `task:review` |
| FR-TASK-012 | 重启 restart | rejected→in_progress | 任务负责人 | — | `POST /tasks/:id/restart` | — |
| FR-TASK-013 | 取消 cancel | unplanned/pending/in_progress→cancelled | 负责人/上级/admin | **reason** | `POST /tasks/:id/cancel` | — |
| FR-TASK-014 | 重分配 reassign | pending/in_progress（状态不变） | 组长/上级/admin | — | `POST /tasks/:id/reassign` | `task:assign` |

**指派审批（FR-TASK-006 assign / FR-TASK-014 reassign）**：项目 **owner 指派项目下任意成员 → 直接生效**（unplanned→pending）；**非 owner 指派 → `pending_approval`**，通知 owner 审核（FR-TASK-021），通过后才生效，驳回转 `cancelled`。指派前调用 **FR-TASK-022 冲突检测**：检查被指派人时间冲突（dueDate 与现有任务重叠）/ 工作量饱和（进行中任务数 ≥ 阈值），返回风险提示，`confirm=true` 可强行指派。

**跨 FR 验收标准 AC**
```gherkin
Scenario: 合法流转成功
  Given 任务状态为 in_progress
    And 当前用户为任务负责人
    And actualHours 已填写
  When 提交审核
  Then 任务状态变为 in_review

Scenario: 终态不可流转
  Given 任务状态为 completed
  When 尝试任何流转操作
  Then 返回 409 "Cannot transition from completed"

Scenario: 乐观锁并发冲突
  Given 任务状态为 pending
    And 用户 A 先读取状态为 pending
    And 用户 B 已将状态改为 in_progress
  When 用户 A 尝试 start 操作
  Then 返回 409 "Task status has changed, please refresh"

Scenario: submit 缺 actualHours
  Given 任务状态为 in_progress
    And actualHours 为空
  When 提交审核
  Then 返回 400 "actualHours is required for submit"

Scenario: reject 缺 comment
  Given 任务状态为 in_review
    And comment 为空
  When 审核人驳回
  Then 返回 400 "comment is required for reject"

Scenario: cancel 缺 reason
  Given 任务状态为 in_progress
    And cancelReason 为空
  When 取消任务
  Then 返回 400 "cancelReason is required"

Scenario: reassign 后 reviewerId 重算
  Given 任务 assignee 从 A 变为 B
    And B 所属部门 leader 为 L2
  When 重分配完成
  Then reviewerId 自动更新为 L2
    And 通知新 assignee B
```

**界面与交互 UI/UX（流转操作通用）**
- 入口：任务详情页右侧操作栏 + 看板拖拽跨列
- 布局：操作按钮组排列（根据当前状态动态显示合法按钮）
- 组件：主按钮（如「提交审核」）/ 次按钮 / Modal（submit 需填工时、reject 需填意见、cancel 需填原因）
- 交互：不可逆操作（submit/reject/cancel/approve）需二次确认 Modal
- 文案：按钮动词与状态转换一致——「开始执行」「提交审核」「通过」「驳回」「重启任务」「取消任务」
- UI 验收：UI-AC1 按钮仅在合法状态显示；UI-AC2 必填字段 Modal 校验在客户端生效；UI-AC3 二次确认 Modal 正确触发

**Failure Mode Tree（流转通用）**
```
失败场景：
├── 并发流转（乐观锁冲突）
│   ├── 表现：用户 A 和 B 同时对同一任务操作
│   ├── 系统行为：先到达的请求成功，后到达的因 WHERE status=? 条件不满足返回 409
│   └── 恢复路径：用户刷新页面看到最新状态后重新操作
├── submit 时子任务未完成
│   ├── 表现：父任务有未完成的子任务时被提交
│   ├── 系统行为：v1.0 不校验子任务完成状态
│   └── 恢复路径：v1.1 引入校验：submit 时检查所有子任务 status=completed
├── 审核人已离职/部门变更
│   ├── 表现：审核环节发现 reviewer 为 disabled 或部门变更
│   ├── 系统行为：提交时 resolveReviewer 实时查询，找到当前有效审核人
│   └── 恢复路径：管理员通过编辑接口或 reassign 更新审核人
└── 审核人审核自己的任务
    ├── 表现：assignee 和 reviewer 为同一人
    ├── 系统行为：v1.0 不禁止自审（解决小团队场景）
    └── 恢复路径：通过项目级审核人配置覆盖（FR-PROJ-012）
```

**⚠️ 风险标记**：状态流转为不可逆操作；乐观锁为并发安全底线；必填字段校验必须双端生效（客户端+服务端）

**完成判定 DoD（流转通用）**
- [ ] typecheck 过　[ ] lint 过
- [ ] 7 条 Gherkin Scenario → 7 个自动化测试
- [ ] Failure Mode 4 个分支全部覆盖
- [ ] 乐观锁所有流转接口生效
- [ ] 必填字段校验双端生效
- [ ] task-machine 统一收口（禁止 handler 内硬编码状态判断）
- [ ] 已补 `task:assign` / `task:review` 权限码（§4.6）
- [ ] UI 9 态已实现（按钮可见性/disabled/loading）
- [ ] 越权用例已纳入 §11.3
- [ ] §4.7 防幻觉自检通过

---

#### FR-TASK-015 看板拖拽

**Story**：作为项目成员，我需要在看板上拖拽任务调整排序或改变状态，以便直观管理任务流程。

**优先级**：P1 · 见 §1.4 F-TASK-03　|　**依赖**：FR-TASK-006~014

**Mental Model** ⭐
> "看板就像白板上的便签，我拖动卡片从左边的列滑到右边的列，任务就自动流转到对应状态。同列内上下拖动就调整优先级排序。如果拖到不允许的列，卡片会弹回原位。"

**业务规则** ⭐
- sortOrder 使用 float 中值插值策略：移到 A(1.0) 和 B(2.0) 之间 → sortOrder = 1.5
- 同列拖拽仅更新 sortOrder；跨列拖拽同时更新 status
- 跨列移动必须通过 task-machine 校验（非法状态转换返回 409）
- 前端乐观更新，失败回滚到原位

**接口**
- `PATCH /api/v1/tasks/:id/move`
- 入参：`{ status?, previousSortOrder?, nextSortOrder? }`

**验收标准 AC**
```gherkin
Scenario: 同列插值排序
  Given 列中 A(sortOrder=1.0) B(sortOrder=2.0)
  When 将 C 拖到 A 和 B 之间
  Then C.sortOrder = 1.5

Scenario: 跨列合法拖拽
  Given 任务 C 在 pending 列
  When 拖拽到 in_progress 列
  Then C.status 变为 in_progress
    And C.sortOrder 按目标列计算

Scenario: 跨列非法拖拽回滚
  Given 任务 C 在 completed 列（终态）
  When 尝试拖拽到其他列
  Then 返回 409
    And 前端卡片回滚到原位
```

**界面与交互 UI/UX**
- 入口：项目详情 → 看板 Tab（`/projects/[id]/board`）
- 布局：7 列水平排列（按 TaskStatus 顺序：unplanned/pending/in_progress/in_review/completed/rejected/cancelled），每列 `320px` 宽，横向滚动
- 组件：dnd-kit（@dnd-kit/sortable）+ 看板列（§5.2 看板列规范）+ 任务卡片 + DragOverlay
- 状态：空（列内无任务显示空状态"无任务"）/ 加载（拖拽中卡片 opacity-50 shadow-lg）
- 交互：拖拽手柄、拖拽时卡片浮起（`shadow-lg`）、松手即时乐观更新、失败回滚（`transition-transform duration-200`）
- 响应式：移动端横向滑动看板列
- UI 验收：UI-AC1 拖拽动画流畅（200ms transition）；UI-AC2 乐观更新失败回滚到原位；UI-AC3 非法目标列视觉反馈（如红色高亮闪烁）

**Failure Mode Tree**
```
失败场景：
├── 乐观更新失败
│   ├── 表现：用户拖拽后 API 返回 409（并发冲突），卡片需要回滚
│   ├── 系统行为：前端捕获 409，逆向动画回滚卡片到原位，Toast 提示"任务状态已变更，请刷新"
│   └── 恢复路径：用户刷新看板后重新拖拽
├── sortOrder 精度耗尽
│   ├── 表现：大量微调后相邻卡片 sortOrder 差 < 0.0001
│   ├── 系统行为：检测到差值过小时触发整列重排（整列 sortOrder 重新按 1000 步进分配）
│   └── 恢复路径：自动重排对用户透明，卡片位置不变
└── 拖拽中网络断开
    ├── 表现：用户拖拽到目标列松手时网络不可用
    ├── 系统行为：前端 API 调用失败，卡片回滚到原位
    └── 恢复路径：恢复网络后重新拖拽
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 3 条 Gherkin Scenario → 3 个自动化测试
- [ ] Failure Mode 3 个分支全部覆盖
- [ ] sortOrder 中值插值正确
- [ ] 乐观更新 + 失败回滚
- [ ] 跨列移动 task-machine 校验
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-TASK-016 子任务管理

**Story**：作为项目成员，我需要创建子任务来拆解复杂任务，以便逐步推进工作。

**优先级**：P1 · 见 §1.4 F-TASK-01　|　**依赖**：FR-TASK-002

**Mental Model** ⭐
> "大任务太复杂了，我拆成几个子任务一步步做。子任务属于同一个项目，但不用单独走审核——父任务通过审核就算完成。"

**业务规则** ⭐
- 支持 **2 层**子任务（父任务 → 子任务 → 孙任务，最大嵌套 2 层；parentTaskId 自引用）
- 子任务 / 孙任务继承父任务 projectId
- 子 / 孙任务不独立走审核流程（无独立 reviewer，随父任务审核）

**接口**
- `GET /api/v1/tasks/:id/subtasks` — 子任务列表
- `POST /api/v1/tasks/:id/subtasks` — 创建子任务（入参同 FR-TASK-002，但 projectId 自动继承）

**验收标准 AC**
```gherkin
Scenario: 创建子任务
  Given 父任务属于项目 P
  When 在父任务下创建子任务 title="子任务1"
  Then 子任务 projectId 自动设为 P
    And parentTaskId 指向父任务

Scenario: 第三层嵌套被拒
  Given 孙任务 S（第 2 层，parentTaskId 指向某子任务）
  When 尝试在 S 下再创建子任务（第 3 层）
  Then 返回 400 "子任务最多 2 层嵌套"
```

**Failure Mode Tree**
```
失败场景：
└── 父任务被删除后子任务悬挂
    ├── 表现：父任务被删除，子任务 parentTaskId 指向不存在的记录
    ├── 系统行为：删除父任务时前置校验子任务是否为空，不为空则拒绝删除（FR-TASK-005）
    └── 恢复路径：先删除所有子任务再删除父任务
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 2 条 Gherkin Scenario → 2 个自动化测试
- [ ] 2 层嵌套限制生效（第 3 层拒绝）
- [ ] projectId 自动继承
- [ ] §4.7 防幻觉自检通过

---

#### FR-TASK-017~018 审核记录

**FR-TASK-017** `GET /api/v1/tasks/:id/reviews` — 审核历史列表（按时间倒序）
**FR-TASK-018** 审核记录自动创建——approve/reject 时自动创建 TaskReview 记录（reviewerId + action + comment + createdAt）

**验收标准 AC**
```gherkin
Scenario: 驳回时创建审核记录
  Given 审核人驳回任务并填写 comment="需补充测试用例"
  When 驳回操作完成
  Then TaskReview 记录包含 reviewerId + action=reject + comment
    And 任务详情页审核历史时间线显示该记录
```

**完成判定 DoD**：typecheck/lint 通过；AC 通过；审核记录不可手动修改/删除；§4.7 防幻觉自检通过。

---

#### FR-TASK-019~020 协作人管理

**FR-TASK-019** `POST /api/v1/tasks/:id/collaborators` — 添加协作人（任务负责人/上级/admin）
**FR-TASK-020** `DELETE /api/v1/tasks/:id/collaborators/:userId` — 移除协作人

**关键规则**：协作人可查看任务详情但不可流转状态；添加时通知被添加人。
**完成判定 DoD**：typecheck/lint 通过；通知触发正确；§4.7 防幻觉自检通过。

---

#### FR-TASK-021 任务审核（创建 / 指派审批）

**Story**：作为项目负责人，我审核非 owner 创建 / 指派的任务，通过后任务才生效。

**优先级**：P0 · 见 §1.4 F-TASK-06　|　**依赖**：FR-TASK-002、FR-TASK-006、§4.2

**业务规则** ⭐
- 审核范围：`pending_approval` 状态的任务（非 owner 创建 / 非 owner 指派触发）
- **通过** → 转 `unplanned`（无 assignee）/ `pending`（有 assignee），任务生效
- **驳回**（必填 reason）→ 转 `cancelled`，通知创建 / 指派人
- 审核人 = 项目负责人 owner（§4.2 终审权，不可下放）
- owner 创建 / 指派免审（直接生效）

**接口**
- `POST /api/v1/tasks/:id/approve`（owner）→ 生效
- `POST /api/v1/tasks/:id/reject`（owner，body: `{ reason }`）→ cancelled
- 权限：项目 owner（运行时校验）

**验收标准 AC**
```gherkin
Scenario: owner 审核通过任务生效
  Given 任务 status=pending_approval（非 owner 创建）
  When 项目 owner 审核通过
  Then 任务转 unplanned/pending 并生效

Scenario: owner 驳回任务
  Given 任务 status=pending_approval
  When owner 驳回 reason="与现有任务重复"
  Then 任务转 cancelled
    And 通知创建人

Scenario: 非 owner 无权审核
  Given 当前用户为项目 member（非 owner）
  When 尝试审核任务
  Then 返回 403
```

**完成判定 DoD**：typecheck/lint 通过；AC 通过；审核人=owner 校验；状态流转正确；通知触发；§4.7 防幻觉自检通过。

---

#### FR-TASK-022 指派冲突检测

**Story**：指派任务时系统检查被指派人时间冲突 / 工作量饱和，提示风险，确认后可强行指派。

**优先级**：P0 · 见 §1.4 F-TASK-09　|　**依赖**：FR-TASK-006

**业务规则** ⭐
- **时间冲突**：被指派人现有任务的执行期 / dueDate 与本次 dueDate 重叠
- **工作量饱和**：被指派人进行中（in_progress / pending）任务数 ≥ 阈值（默认 5），或预估工时合计超载
- 检测结果作为**风险提示返回，不阻塞**；`confirm=true` 强行指派
- 关联 FR-TASK-006 assign / FR-TASK-014 reassign

**接口**
- `GET /api/v1/tasks/assign-check?assigneeId=&dueDate=&estimatedHours=` → `{ timeConflicts[], workloadLevel, risks[] }`
- 指派接口 `POST /tasks/:id/assign` 带 `confirm` 参数

**验收标准 AC**
```gherkin
Scenario: 时间冲突提示
  Given 被指派人 U 已有任务 dueDate=6/20，本次 dueDate=6/20
  When 检测指派冲突
  Then 返回 timeConflicts=[任务X]，提示风险

Scenario: 工作量饱和提示
  Given 被指派人 U 已有 5 个进行中任务
  When 检测
  Then workloadLevel=saturated，提示

Scenario: 强行指派
  Given 检测返回风险
  When 指派 confirm=true
  Then 指派成功（记录风险标记）
```

**完成判定 DoD**：typecheck/lint 通过；AC 通过；冲突 / 饱和检测正确；confirm 强指派；§4.7 防幻觉自检通过。

---

#### FR-TASK-023 任务进度更新

**Story**：作为任务责任人，我可以实时更新任务工时和进度（工时必填、完成事项选填），区别于提交审核。

**优先级**：P0 · 见 §1.4 F-TASK-10　|　**依赖**：FR-TASK-008

**业务规则** ⭐
- 操作人：已指派 / 领取的任务负责人（assignee）
- **工时 hours 必填**（本次记录工时），**完成事项 note 选填**（具体做了什么）
- 记入 `TaskProgressLog` 流水；累计更新 Task.actualHours
- **任务状态不变**（仍 in_progress）；这是过程记录，非提交节点（submit 才转 in_review）
- 任意时刻可多次更新

**接口**
- `POST /api/v1/tasks/:id/progress`（body: `{ hours, note? }`）→ 记录流水
- `GET /api/v1/tasks/:id/progress` → 工时流水列表（时间倒序）
- 权限：任务 assignee

**验收标准 AC**
```gherkin
Scenario: 更新进度（工时必填）
  Given 任务负责人为 U，任务 in_progress
  When U 提交进度 hours=2.5 note="完成接口联调"
  Then TaskProgressLog 新增一条
    And Task.actualHours 累计更新

Scenario: 工时缺失被拒
  Given 任务负责人提交进度未填 hours
  Then 返回 400 "hours is required"

Scenario: 非负责人不可更新
  Given 当前用户非任务 assignee
  When 尝试更新进度
  Then 返回 403
```

**完成判定 DoD**：typecheck/lint 通过；AC 通过；工时累计；工时必填校验；非负责人拦截；§4.7 防幻觉自检通过。

---

#### FR-TASK-024 任务多项目关联

**Story**：任务可关联一个或多个项目（主项目 + 关联项目），创建后也可再关联 / 取消。

**优先级**：P0 · 见 §1.4 F-TASK-07　|　**依赖**：FR-TASK-002

**业务规则** ⭐
- **主项目 projectId**（创建时指定，驱动权限 / 看板 / org-scope，不可改为关联项目）
- **关联项目** linkedProjectIds（`TaskProjectLink`，仅标记 / 可见，后置可加 / 删）
- 关联项目的成员可在本项目视图**只读可见**该任务；流转仅在主项目
- owner / 任务创建人可管理关联

**接口**
- `POST /api/v1/tasks/:id/linked-projects`（body: `{ projectIds[] }`，添加关联）
- `DELETE /api/v1/tasks/:id/linked-projects/:pid`（取消关联）
- `GET /api/v1/tasks/:id/linked-projects`（关联项目列表）
- 权限：项目 owner 或任务创建人

**验收标准 AC**
```gherkin
Scenario: 关联多项目
  Given 任务主项目=P1
  When 添加关联项目 P2、P3
  Then TaskProjectLink 记录 P2、P3
    And P2/P3 成员可只读见该任务

Scenario: 后置关联
  Given 任务已存在（无关联项目）
  When 创建后添加关联 P2
  Then 关联生效

Scenario: 流转仅在主项目
  Given 任务关联 P2（非主项目）
  When P2 成员尝试流转任务
  Then 返回 403（关联项目只读）
```

**完成判定 DoD**：typecheck/lint 通过；AC 通过；主项目权限边界；关联项目只读；§4.7 防幻觉自检通过。

---

#### FR-TASK-025 任务标签

**Story**：任务可创建或选择项目内标签，灵活对任务分组筛选。

**优先级**：P0 · 见 §1.4 F-TASK-08　|　**依赖**：FR-TASK-002

**业务规则** ⭐
- 标签作用域：**项目内**（`Tag.projectId`），owner / manager 维护
- 任务可打**多个标签**（`TaskTag`）
- 任务列表 / 看板可按标签**筛选分组**

**接口**
- `POST /api/v1/projects/:id/tags`（创建标签，owner/manager，body: `{ name, color? }`）
- `GET /api/v1/projects/:id/tags`（项目标签列表）
- `POST /api/v1/tasks/:id/tags`（body: `{ tagIds[] }`，打标签）
- `DELETE /api/v1/tasks/:id/tags/:tagId`（移除标签）
- 任务列表支持 `?tagId=` 筛选

**验收标准 AC**
```gherkin
Scenario: 创建项目标签
  Given 项目 owner
  When 创建标签 name="前端" color="#3b82f6"
  Then 标签归属于该项目

Scenario: 任务打多标签
  Given 任务 T，项目有标签 A、B
  When 给 T 打标签 A、B
  Then T 关联 A、B
    And 列表可按 A 筛选到 T

Scenario: 非项目成员不可见标签
  Given 非项目成员
  When 尝试访问项目标签
  Then 返回 403
```

**完成判定 DoD**：typecheck/lint 通过；AC 通过；标签项目内隔离；任务多标签；按标签筛选；§4.7 防幻觉自检通过。

---

### 7.5 工作台 Dashboard（DASH）

#### FR-DASH-001 工作台概览

**Story**：作为登录用户，我需要在首页看到聚合的个人工作数据，以便快速掌握今日工作焦点。

**优先级**：P0 · 见 §1.4 F-DASH-01　|　**依赖**：§4.2、FR-TASK-001、FR-PROJ-001

**Mental Model** ⭐
> "登录后第一眼看到的是工作台——顶部四张卡片告诉我待处理、待审核、已逾期、活跃项目各有多少。往下是我的任务按状态分 Tab，右边是待我审核的队列。不同的角色看到的数据范围不同：leader 看到全部门的，member 只看到自己的。"

**业务规则** ⭐
- 按 org-scope 过滤（仅用户可见数据）
- 聚合数据 Redis 缓存 60s
- 概览直查 DB（非实时流计算）

**接口**
- `GET /api/v1/dashboard/overview` — 聚合：待办焦点、状态统计、待审核队列（前 5 + 总数）、负责项目概览、团队动态（最近 10 条）
- `GET /api/v1/dashboard/my-tasks` — 我的任务列表（分状态 Tab）
- `GET /api/v1/dashboard/review-queue` — 待我审核队列

**验收标准 AC**
```gherkin
Scenario: 工作台概览数据正确
  Given 当前用户有 3 个 pending 任务、2 个 in_review 审核项
  When 请求 /api/v1/dashboard/overview
  Then 概览统计卡显示：待处理=3、待审核=2
    And 数据仅包含用户权限范围内的任务

Scenario: 不同角色数据隔离
  Given dept_leader 和 member 分别在浏览器中查看工作台
  When 分别请求概览数据
  Then leader 看到本部门+下级所有任务统计
    And member 仅看到自己的任务统计
```

**界面与交互 UI/UX**
- 入口：登录后默认跳转 `/dashboard`，侧边栏「📊 工作台」
- 布局（网格）：
  - 顶部：四张统计卡（待处理/待审核/已逾期/活跃项目）——大数字 + 标签
  - 中左（60% 宽）：我的任务（状态 Tab 切换：pending/in_progress/in_review）
  - 中右（40% 宽）：待我审核队列（前 5 条 + "查看全部"）
  - 底部：团队动态时间线（最近 10 条操作）
- 状态：空（每区块独立空状态文案：如"暂无待处理任务，去项目看板看看吧"）/ 加载（骨架屏）
- UI 验收：UI-AC1 数据按 org-scope 正确过滤；UI-AC2 各区块独立加载不阻塞彼此；UI-AC3 统计卡数字与列表数据一致

**Failure Mode Tree**
```
失败场景：
├── 大数据量 leader 概览查询慢
│   ├── 表现：部门负责人的概览聚合扫描大量任务
│   ├── 系统行为：Redis 缓存 60s 降低 DB 压力；聚合查询限制返回量（前 5 条 + 总数）
│   └── 恢复路径：用户按项目维度跳转列表页查看完整数据
└── 缓存数据与实际不一致
    ├── 表现：刚创建的任务在工作台统计中未体现
    ├── 系统行为：Redis TTL 60s，最多延迟 60s 体现
    └── 恢复路径：用户手动刷新或等待 60s 自动更新
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 2 条 Gherkin Scenario → 2 个自动化测试
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] org-scope 过滤正确
- [ ] Redis 缓存 60s TTL
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

#### FR-DASH-002 我的任务（分状态）

**Story**：作为用户，我需要按状态分组查看自己的任务列表，以便聚焦当前阶段的工作。

**接口**：`GET /api/v1/dashboard/my-tasks?status=&page=&pageSize=`
**界面与交互 UI/UX**：工作台中左区域，状态 Tab 切换（待处理/进行中/待验收），每个 Tab 显示任务卡片列表（标题 + 项目 + 截止日期 + 优先级标签）
**完成判定 DoD**：typecheck/lint 通过；Tab 切换正确；分页正常；§4.7 防幻觉自检通过。

---

#### FR-DASH-003 待我审核队列

**Story**：作为审核人/leader，我需要看到待我审核的任务队列，以便快速完成审核决策。

**接口**：`GET /api/v1/dashboard/review-queue?page=&pageSize=`
**界面与交互 UI/UX**：工作台中右区域，列表显示前 5 条（标题 + 提交人 + 提交时间），底部"查看全部"链接跳转全局审核列表。空状态："暂无待审核任务"
**完成判定 DoD**：typecheck/lint 通过；仅显示待当前用户审核的任务；§4.7 防幻觉自检通过。

---

### 7.6 日历视图（CAL）

#### FR-CAL-001 日历月视图

**Story**：作为用户，我需要以月历视图查看所有任务的截止日期分布，按状态着色区分。

**优先级**：P1 · 见 §1.4 F-CAL-01　|　**依赖**：§4.2、FR-TASK-001

**Mental Model** ⭐
> "日历就是个大型月视图，哪天有任务到期一目了然。已完成的绿色、进行中的蓝色、快到期的红色标记——不用翻列表就能感知节奏。点某天能看到当天到期的任务列表。"

**业务规则** ⭐
- 基于 `dueDate`，排除 `cancelled`
- 按状态着色（§6.4 状态色表）
- 到期日红色高亮
- 应用 org-scope 过滤

**接口**
- `GET /api/v1/calendar/events?startDate=&endDate=&projectId=&assigneeId=`

**验收标准 AC**
```gherkin
Scenario: 月历显示任务
  Given 6 月有 3 个 dueDate 不同的任务
  When 查看 6 月月历
  Then 3 个日期格内显示对应任务的彩色圆点
    And completed 任务为绿色、in_progress 为蓝色

Scenario: 今天到期的任务红色标注
  Given 任务 dueDate = 今天
  When 查看月历
  Then 该日期格红色边框高亮
```

**界面与交互 UI/UX**
- 入口：侧边栏 → 日历（`/calendar`）
- 布局：CSS Grid 7 列月历 + 顶部月份切换导航（← 上月 / 今天 / 下月 →）
- 组件：月历网格 + 日期单元格（内含最多 3 个任务圆点，超过显示 "+N"）+ 月份导航
- 状态：空（无任务日期空白格）/ 加载（骨架月历）
- 交互：点击日期 → 下方显示该日任务列表；点击任务圆点 → 跳转任务详情
- UI 验收：UI-AC1 状态色圆点正确；UI-AC2 到期日红色边框；UI-AC3 月份切换流畅

**Failure Mode Tree**
```
失败场景：
├── 单日任务过多（>20 个）
│   ├── 表现：日期格内挤满圆点无法辨认
│   ├── 系统行为：格内最多显示 3 个圆点 + "+N" 标记
│   └── 恢复路径：点击该日期展开完整任务列表
└── 跨月边界事件请求
    ├── 表现：月历显示需要上月末和下月初的几天数据
    ├── 系统行为：API 请求时间范围 = 月历显示的所有日期（含前后填充日）
    └── 恢复路径：API 自动处理扩展时间范围
```

**完成判定 DoD**
- [ ] typecheck 过　[ ] lint 过
- [ ] 2 条 Gherkin Scenario → 2 个自动化测试
- [ ] Failure Mode 2 个分支全部覆盖
- [ ] org-scope 过滤生效
- [ ] cancelled 任务排除
- [ ] UI 9 态已实现
- [ ] §4.7 防幻觉自检通过

---

### 7.7 复盘统计（ANALYTICS）

**完成率计算公式（统一）**：`completed / (total - cancelled)`，已取消不计入分母。

| FR | 功能 | API | 权限 | 关键说明 |
| --- | --- | --- | --- | --- |
| FR-ANALYTICS-001 | 个人效率分析 | `GET /api/v1/analytics/personal` | 登录即可（仅看自己） | 任务统计、状态分布饼图、月度趋势折线图、平均周期 |
| FR-ANALYTICS-002 | 项目统计分析 | `GET /api/v1/analytics/projects` | 项目成员可见 | 进度(完成率)/工时(预估vs实际)/成员贡献度 |
| FR-ANALYTICS-003 | 团队统计 | `GET /api/v1/analytics/team` | leader+ 可见 | 人均负载、完成率排名、部门对比 |
| FR-ANALYTICS-004 | 周报 | `GET /api/v1/analytics/reports/weekly` | 登录即可 | 本周完成任务 + 新创建任务 + 进行中任务汇总 |
| FR-ANALYTICS-005 | 月报 | `GET /api/v1/analytics/reports/monthly` | 登录即可 | 同上按月维度，含月度趋势对比 |
| FR-ANALYTICS-006 | 数据导出 | `GET /api/v1/analytics/export?type=&format=&startDate=&endDate=` | leader+ 可见 | format=csv|json；type=personal|project|team |

**Mental Model** ⭐
> "统计页面就是我的数据仪表盘——个人维度看我的效率和趋势，项目维度看整体进度，leader 还能看团队排名。周报不用我写，系统自动汇总我这周完成了什么、新开了什么。支持导出 CSV 给领导汇报。"

**验收标准 AC（关键）**
```gherkin
Scenario: 完成率计算排除 cancelled
  Given 项目有 10 个任务：5 completed、2 cancelled、3 in_progress
  When 计算完成率
  Then 完成率 = 5 / (10-2) = 62.5%（cancelled 不计分母）
```

**Failure Mode Tree**
```
失败场景：
├── 统计查询大数据量超时
│   ├── 表现：年度统计扫描大量任务导致查询 > 2s
│   ├── 系统行为：默认统计范围为本月，可手动选择时间范围；数据库聚合函数优化
│   └── 恢复路径：缩小时间范围
└── leader 查看团队统计时含已停用用户
    ├── 表现：已停用用户的历史任务数据仍需纳入统计
    ├── 系统行为：统计基于 Task 表，不过滤 disabled 用户的已完成任务
    └── 恢复路径：正常——历史数据用于统计是预期行为
```

**界面与交互 UI/UX**
- 入口：侧边栏 → 统计（下拉：个人/项目/团队/报表）
- 布局：时间范围选择器 + 统计卡片行 + 图表区（饼图/柱状图/折线图）+ 数据表格
- 组件：Recharts 图表库 + 统计卡片（大数字 + 环比变化百分比）
- UI 验收：UI-AC1 图表正确渲染；UI-AC2 时间范围筛选联动

**完成判定 DoD**：typecheck/lint 通过；完成率公式正确；org-scope 过滤（团队统计）；UI 9 态已实现；§4.7 防幻觉自检通过。

---

### 7.8 通知系统（NOTI）

| FR | 功能 | API | 关键说明 |
| --- | --- | --- | --- |
| FR-NOTI-001 | 通知列表 | `GET /api/v1/notifications?type=&isRead=&page=&pageSize=` | 分页、按类型筛选、按时间倒序 |
| FR-NOTI-002 | 标记已读 | `PATCH /api/v1/notifications/:id/read` | 单条标记 |
| FR-NOTI-003 | 全部已读 | `PATCH /api/v1/notifications/read-all` | 一次性标记所有未读 |
| FR-NOTI-004 | 未读计数 | `GET /api/v1/notifications/unread-count` | 用于侧边栏红点徽章 |
| FR-NOTI-005 | 飞书推送 | Webhook 交互卡片 | lark_md 格式模板；送达失败不重试（v1.0） |
| FR-NOTI-006 | 获取偏好 | `GET /api/v1/profile/notification-prefs` | 按通知类型返回渠道配置 |
| FR-NOTI-007 | 更新偏好 | `PUT /api/v1/profile/notification-prefs` | 全量替换 |

**渠道决策级联**：用户个人偏好 → 系统默认配置 → 兜底 `both`。

**通知触发场景（6 种）**：assign / review_request / review_result / collaborator_added / deadline_reminder / task_cancelled。各场景触发时机见 §8.3 迁移表副作用列。

**Mental Model** ⭐
> "有人给我分配任务、提交审核、驳回/通过——系统自动通知我。站内通知在侧边栏有个红点数字，飞书也会收到卡片消息。我可以设置哪些通知只发站内、哪些双通道。"

**界面与交互 UI/UX**
- 入口：侧边栏通知铃铛图标（含未读红点数字）+ 通知列表页（`/notifications`）
- 布局：筛选栏（全部/未读/按类型）+ 通知卡片列表（图标 + 标题 + 时间 + 已读/未读状态）
- 交互：点击通知卡片跳转关联任务/项目；点击"全部已读"按钮；单条 hover 显示"标记已读"
- UI 验收：UI-AC1 未读通知视觉区分（左侧蓝色竖线或加粗）；UI-AC2 未读计数实时更新

**Failure Mode Tree**
```
失败场景：
├── 飞书 Webhook 推送失败
│   ├── 表现：飞书服务器不可达或 Webhook URL 失效
│   ├── 系统行为：v1.0 记录失败日志但不重试；站内通知正常创建
│   └── 恢复路径：管理员检查 Webhook URL 配置后手动触发重推（v1.1 引入重试队列）
└── 高频操作产生通知风暴
    ├── 表现：同一任务被快速 reject→restart→submit→reject 循环
    ├── 系统行为：每次流转独立发送通知，不做合并
    └── 恢复路径：v1.1 引入通知合并（同任务 5 分钟内同类通知合并为一条）
```

**完成判定 DoD**：typecheck/lint 通过；6 种通知触发正确；渠道级联逻辑正确；UI 9 态已实现；§4.7 防幻觉自检通过。

---

### 7.9 系统设置与其他（SYS）

| FR | 功能 | API | 权限码 | 关键说明 |
| --- | --- | --- | --- | --- |
| FR-SYS-001 | 产品线列表 | `GET /api/v1/settings/product-lines` | 登录即可 | — |
| FR-SYS-002 | 创建产品线 | `POST /api/v1/settings/product-lines` | `system:config` | 仅 admin |
| FR-SYS-003 | 编辑产品线 | `PATCH /api/v1/settings/product-lines/:id` | `system:config` | — |
| FR-SYS-004 | 删除产品线 | `DELETE /api/v1/settings/product-lines/:id` | `system:config` | 关联项目时不允删 |
| FR-SYS-005 | 系统配置列表 | `GET /api/v1/settings/configs` | `system:config` | KV 键值对 |
| FR-SYS-006 | 更新系统配置 | `PUT /api/v1/settings/configs` | `system:config` | 全量替换 |
| FR-SYS-007 | 操作日志查询 | `GET /api/v1/logs?userId=&entityType=&entityId=&action=&startDate=&endDate=` | `logs:view` | 哈希链可校验完整性 |
| FR-SYS-008 | 文件列表 | `GET /api/v1/files?taskId=` | 登录即可 | — |
| FR-SYS-009 | 上传文件 | `POST /api/v1/files` | 登录即可 | multipart/form-data；关联 taskId |
| FR-SYS-010 | 下载文件 | `GET /api/v1/files/:id/download` | 登录即可 | 流式返回 |
| FR-SYS-011 | 删除文件 | `DELETE /api/v1/files/:id` | 上传者/admin | 关联任务已删除则不允删 |
| FR-SYS-012 | 全局搜索 | `GET /api/v1/search?q=&entity=` | 登录即可 | 跨实体全文搜索（任务/项目/用户）；结果受 org-scope 过滤 |
| FR-SYS-013 | 获取个人资料 | `GET /api/v1/profile` | 登录即可 | — |
| FR-SYS-014 | 更新个人资料 | `PUT /api/v1/profile` | 登录即可 | 仅可更新姓名/手机/职位/头像；不可改邮箱和部门 |

**完成判定 DoD**：各 FR typecheck/lint 通过；权限门禁正确；org-scope 适用接口已过滤；§4.7 防幻觉自检通过。

---

## 8. 关键流程与状态机

### 8.1 项目状态机（5 态）

> 项目生命周期：创建（member 待审批 / leader 直接立项）→ 进行中 → 完成 / 归档。`pending_approval` / `rejected` 由 FR-PROJ-013 审批流引入；状态枚举见 §6.4。

```mermaid
stateDiagram-v2
    [*] --> pending_approval: member 创建 · FR-PROJ-002
    [*] --> active: 管理人员创建 · FR-PROJ-002
    pending_approval --> active: 审批通过 · FR-PROJ-013
    pending_approval --> rejected: 审批驳回 · FR-PROJ-013
    active --> completed: 全部任务完成（手动标记）
    active --> archived: 归档 · FR-PROJ-005
    completed --> archived: 归档
    archived --> active: 恢复 · FR-PROJ-006
    rejected --> [*]: 不立项（需重新发起）
    completed --> [*]
```

| 起 | 止 | 触发 | 操作者 | 说明 |
| --- | --- | --- | --- | --- |
| — | pending_approval | FR-PROJ-002 创建 | member | 待审批，不可创建任务 |
| — | active | FR-PROJ-002 创建 | leader 级 | 直接立项，通知 owner |
| pending_approval | active | FR-PROJ-013 通过 | dept_leader | 立项 + 通知 owner |
| pending_approval | rejected | FR-PROJ-013 驳回 | dept_leader | 不立项 + 通知创建人 |
| active | completed | 手动标记 | owner | 全部任务完成 |
| active / completed | archived | FR-PROJ-005 | owner | 软归档 |
| archived | active | FR-PROJ-006 | owner | 恢复 |

**禁止转换**：`rejected` → 任意（不可恢复，需重新发起）；`archived` → `completed`；`completed` → `active`（需先归档再恢复）。

### 8.2 任务状态机（8 态）

```mermaid
stateDiagram-v2
    [*] --> pending_approval: 非 owner 创建/指派(FR-TASK-002/006)
    [*] --> unplanned: owner 创建(无 assignee)
    pending_approval --> unplanned: owner 审核通过(FR-TASK-021)
    pending_approval --> cancelled: owner 驳回(FR-TASK-021) 强制登记 reason
    unplanned --> pending: assign(FR-TASK-006) / claim(FR-TASK-007)
    pending --> in_progress: start(FR-TASK-008)
    in_progress --> in_review: submit(FR-TASK-009) 强制登记 actualHours
    in_review --> completed: approve(FR-TASK-010)
    in_review --> rejected: reject(FR-TASK-011) 强制登记 comment
    rejected --> in_progress: restart(FR-TASK-012)
    unplanned --> cancelled: cancel(FR-TASK-013) 强制登记 reason
    pending --> cancelled: cancel
    in_progress --> cancelled: cancel
    completed --> [*]
    cancelled --> [*]
```

### 8.3 迁移表（完整）

| 起 | 止 | 触发 FR | 前置权限码（§4.1） | 副作用 |
| --- | --- | --- | --- | --- |
| unplanned | pending | FR-TASK-006 assign | `task:assign` | reviewerId 自动解析；通知 assignee（assign 类型） |
| unplanned | pending | FR-TASK-007 claim | — | 通知项目 leader |
| pending | in_progress | FR-TASK-008 start | — | — |
| in_progress | in_review | FR-TASK-009 submit | — | 通知 reviewer（review_request 类型）；创建 TaskReview 待审核记录 |
| in_review | completed | FR-TASK-010 approve | `task:review` | 记录 completedAt；创建 TaskReview；通知 assignee（review_result 类型） |
| in_review | rejected | FR-TASK-011 reject | `task:review` | 创建 TaskReview(含 comment)；通知 assignee（review_result 类型） |
| rejected | in_progress | FR-TASK-012 restart | — | — |
| unplanned/pending/in_progress | cancelled | FR-TASK-013 cancel | — | 记录 cancelledAt+cancelReason；通知协作人（task_cancelled 类型） |
| pending/in_progress | (不变) | FR-TASK-014 reassign | `task:assign` | reviewerId 重算；通知新 assignee（assign 类型） |

**禁止转换**：in_review→cancelled / completed→任意 / cancelled→任意 / 任意→self

### 8.4 审核人解析时序

```mermaid
sequenceDiagram
    participant C as 创建人/指派者
    participant API as Task API
    participant RES as resolveReviewer
    participant DB as PostgreSQL
    C->>API: POST /tasks (assigneeId=A)
    API->>RES: resolveReviewer(projectId, A)
    RES->>DB: 查询 ProjectReviewerConfig WHERE projectId
    alt 有项目级覆盖
        DB-->>RES: reviewer=R
    else 无覆盖
        RES->>DB: 查询 A 的部门
        loop 沿部门树向上回溯
            RES->>DB: 查询该部门首个 dept_leader/team_leader
        end
        DB-->>RES: reviewer=L
    end
    RES-->>API: reviewerId
    API->>DB: INSERT Task (reviewerId)
```

### 8.5 通知触发决策流程

```mermaid
graph TD
    A[状态流转事件] --> B{通知类型}
    B --> C[查询接收人 notification prefs]
    C --> D{用户偏好配置}
    D -->|in_app| E[仅创建站内通知]
    D -->|feishu| F[仅发送飞书卡片]
    D -->|both| G[站内通知 + 飞书卡片]
    D -->|none| H[跳过通知]
    D -->|未配置| I[查系统默认配置]
    I -->|未配置| G
```

---

## 9. 非功能需求 NFR

| 维度 | 要求 |
| --- | --- |
| 性能 | 列表查询 P99 < 500ms；首屏加载 < 2s（4G 网络）；权限缓存命中率 > 90% |
| 安全 | 全站 HTTPS（内网部署可例外）；密码 bcrypt 哈希；敏感操作二次确认；NEXTAUTH_SECRET ≥ 32 字节随机值 |
| 兼容 | Chrome 90+, Edge 90+, Firefox 88+, Safari 14+ |
| 可用性 | ≥ 99%（月度，排除计划维护窗口） |
| 数据备份 | 数据库每日自动备份，保留 30 天 |
| 并发 | 支持 500 人同时在线；乐观锁保护状态流转并发安全 |
| PWA | manifest.json 存在；v1.0 不实现 Service Worker 离线能力（见 Q7） |
| 审计 | OperationLog 哈希链（prevHash + hash），verifyAuditChain() 完整性校验 |
| 国际化 | v1.0 仅中文（zh-CN） |
| 测试 | Vitest 框架；关键路径优先（状态机/org-scope/权限门禁） |

---

## 10. 产品路线图

### 10.1 版本规划总览

| 版本 | 定位 | 预计交付 | 核心目标 |
| --- | --- | --- | --- |
| v1.0 MVP | 核心闭环可跑通 | 2026-Q2 | 组织架构 + 任务 7 状态机 + 审核门禁 + 权限全链路打通 |
| v1.1 | 体验增强 | 2026-Q3 | 看板拖拽优化 + 通知双通道完善 + PWA 安装 + 密码锁定 |
| v1.2 | 数据与分析 | 2026-Q4 | 日历多维筛选 + 复盘统计增强 + 定时通知 + 回收站 |
| v2.0 | 智能与集成 | 待定 | AI 辅助任务拆解 / 飞书深度集成 / 自动化规则 |

### 10.2 MVP 功能清单（v1.0 必须交付）

> MVP = 用户能走通「登录 → 创建项目 → 创建任务 → 指派 → 执行 → 提交审核 → 通过」全链路，且有权限和审计保底。

| 特性编号 | 功能 | 优先级 | 出口标准 |
| --- | --- | :-: | --- |
| F-AUTH-01 | 邮箱密码登录 + 会话 | P0 | 登录/登出可用、JWT 7 天、获取当前用户 |
| F-ORG-01 | 部门树 CRUD | P0 | 多层级部门树可创建/查看/编辑/删除 |
| F-ORG-02 | 用户管理 | P0 | 创建/编辑/停用/角色分配、部门调动 |
| F-ORG-03 | 角色权限 | P0 | 22 权限码 × 5 角色、Redis 缓存生效 |
| F-PROJ-01 | 项目 CRUD | P0 | 创建/编辑/详情/归档/恢复 |
| F-PROJ-02 | 项目成员管理 | P0 | 添加/移除/角色变更、owner 跨部门邀请 |
| F-PROJ-04 | 项目创建审批 | P0 | member 创建需直属 leader 审批；leader 直接创建 |
| F-PROJ-05 | 项目负责人管理 | P0 | 唯一 owner、创建时指定 / 后置变更、权限转移 |
| F-TASK-01 | 任务 CRUD | P0 | 创建/编辑/删除/详情、子任务 2 层 |
| F-TASK-02 | 状态机流转（8 态） | P0 | 全状态流转 + 审核门禁（必填校验）+ 乐观锁 |
| F-TASK-06 | 任务审核（创建/指派审批） | P0 | 非 owner 创建/指派 → pending_approval → owner 审核 |
| F-TASK-07 | 任务多项目关联 | P0 | 主项目 + 关联项目（后置可改） |
| F-TASK-08 | 任务标签 | P0 | 项目内标签，任务分组 |
| F-TASK-09 | 指派冲突检测 | P0 | 时间冲突 / 工作量饱和风险提示 |
| F-TASK-10 | 任务进度更新 | P0 | 责任人实时记工时 / 事项 |
| F-DASH-01 | 工作台 Dashboard | P0 | 权限驱动的个人数据聚合（概览+任务+审核队列） |

### 10.3 后续版本规划

> 本表列后续版本的需求评审重点项；**非 MVP 特性的完整版本映射以 §1.3「后续版本」表为准**（二者一致，§1.3 为权威）。

| 特性编号 | 功能 | 目标版本 | 前置依赖 |
| --- | --- | :-: | --- |
| F-TASK-03 | 看板拖拽优化（触摸支持、排序持久化） | v1.1 | F-TASK-02 |
| F-NOTI-02 | 飞书推送（重试队列、送达监控） | v1.1 | F-NOTI-01 |
| F-NOTI-03 | 通知偏好（UI 完善） | v1.1 | F-NOTI-01 |
| NFR | PWA 离线可用 + 移动安装 | v1.1 | manifest.json |
| F-AUTH-01 | 密码错误锁定（5 次/15 分钟） | v1.1 | — |
| F-CAL-01 | 日历增强（周视图、多维着色） | v1.2 | F-CAL-01 |
| F-ANALYTICS-04~05 | 报表增强（同比环比、图表导出） | v1.2 | F-ANALYTICS-01~03 |
| F-SYS-03 | 操作日志（高级筛选、审计报告） | v1.2 | OperationLog |
| F-NOTI-01 | deadline_reminder 定时扫描 | v1.2 | 定时任务基础设施 |
| — | 回收站（任务/项目软删除恢复） | v1.2 | — |
| — | AI 辅助任务拆解 | v2.0 | 技术评估 |
| — | 飞书 SSO 登录 | v2.0 | 飞书开放平台对接 |
| — | 甘特图视图 | v2.0 | 任务依赖关系 |

---

## 11. 附录

### 11.1 需求-AC-UI 追溯矩阵（关键 FR 摘录）

| FR-ID | 业务 AC 数 | Gherkin Scenario | UI-AC 数 | 核心测试点 | 说明 |
| --- | --- | --- | --- | --- | --- |
| FR-AUTH-001 | 3 | 有效登录/错误密码/停用账号 | 2 | JWT 签发/停用拦截/中文错误提示 | §7.1 |
| FR-AUTH-003 | 3 | 成功改密/旧密码错/新密码过短 | 2 | 密码校验/session 保持 | §7.1 |
| FR-ORG-005 | 2 | 删除空部门/有成员被拒 | — | 前置校验（子部门+成员+项目） | §7.2 |
| FR-PROJ-002 | 3 | 创建成功/空名称/无权限 | 2 | owner 自动设/成员校验 | §7.3 |
| FR-TASK-002 | 4 | 无assignee/有assignee/越权/非成员 | 3 | canAssignTo/resolveReviewer | §7.4 |
| FR-TASK-006~014 | 7 | 合法流转/终态/乐观锁/必填×3/reassign | 3 | 状态机全路径+乐观锁+双端校验 | §7.4 |
| FR-TASK-015 | 3 | 同列插值/跨列合法/跨列非法回滚 | 3 | sortOrder 中值/乐观更新/失败回滚 | §7.4 |
| FR-TASK-005 | 3 | 删除unplanned/in_progress被拒/有子任务 | 2 | 状态校验/子任务阻塞 | §7.4 |
| FR-DASH-001 | 2 | 概览正确/角色隔离 | 3 | org-scope过滤/Redis缓存/独立加载 | §7.5 |
| FR-CAL-001 | 2 | 月历显示/到期红色 | 3 | 状态着色/org-scope/期满标注 | §7.6 |
| FR-PROJ-013 | 3 | 审批通过立项 / 驳回 / 非直属被拒 | — | 审批人=直属 leader / 状态流转 / 通知 | §7.3 |
| FR-PROJ-014 | 2 | 转让负责人 / 非 owner 被拒 | — | 权限随 owner 转移 / 唯一 owner | §7.3 |
| FR-TASK-021 | 3 | owner 通过生效 / 驳回 cancelled / 非 owner 无权 | — | 审核人=owner / pending_approval 流转 | §7.4 |
| FR-TASK-022 | 3 | 时间冲突 / 工作量饱和 / 强指派 | — | 冲突检测 / 风险提示 / confirm | §7.4 |
| FR-TASK-023 | 3 | 工时必填 / 累计 actualHours / 非负责人拦截 | — | 进度流水 / 区别 submit | §7.4 |
| FR-TASK-024 | 3 | 关联多项目 / 后置关联 / 关联项目只读 | — | 主项目权限边界 / TaskProjectLink | §7.4 |
| FR-TASK-025 | 3 | 创建标签 / 打多标签 / 按标签筛选 | — | 项目内标签 / TaskTag | §7.4 |

### 11.2 原型与参考

- **设计参考图片**：`docs/design-reference.jpg`（深色主题看板界面）
- **设计规范文档**：[2026-06-16-workbit-design-spec.md](../specs/2026-06-16-workbit-design-spec.md)
- **API 设计文档**（接口 body 单一信源）：[2026-06-16-workbit-api-design.md](../specs/2026-06-16-workbit-api-design.md)
- **数据模型定义**：[prisma/schema.prisma](../../../prisma/schema.prisma)
- **权限与种子数据**：[prisma/seed.ts](../../../prisma/seed.ts)
- **CLAUDE.md（编码约定）**：[CLAUDE.md](../../../CLAUDE.md)
- **实现计划**：[docs/superpowers/plans/2026-06-12-project-management-plan.md](../plans/2026-06-12-project-management-plan.md)

### 11.3 安全 / 越权测试矩阵（集中核对，审核重点 🔒）

| 用例 | 角色 | 操作 | 数据归属 | 预期 |
| --- | --- | --- | --- | --- |
| SEC-01 | member | 提交他人任务（submit） | 非本人 assigned | 403（非 assignee 不可 submit） |
| SEC-02 | member | 审核任务（approve/reject） | 非本人 reviewer | 403（缺 task:review 权限） |
| SEC-03 | member | 删除他人任务 | 非本人 | 403（缺 task:delete 权限） |
| SEC-04 | member | 指派任务给他人 | 非本项目 owner 指派 | 进入 pending_approval（非 owner 指派需 owner 审核，FR-TASK-021） |
| SEC-05 | member | 查看他人任务列表 | 非本人相关 | 不可见（org-scope 过滤） |
| SEC-06 | member | 创建项目 | — | 进入 pending_approval（member 创建需直属 leader 审批，FR-PROJ-013） |
| SEC-07 | member | 停用用户 | — | 403（缺 user:disable 权限） |
| SEC-08 | member | 跨部门指派 | 非下级部门 | 403（canAssignTo 拒绝） |
| SEC-09 | dept_leader | 查看平级部门任务 | 平级部门 | 不可见（org-scope 过滤） |
| SEC-10 | dept_leader | 查看下级部门任务 | 下级部门 | 放行（org-scope 含下属） |
| SEC-11 | 未登录 | 访问任意 /api/v1/* | — | 401（middleware 拦截） |
| SEC-12 | member | 修改他人密码 | 非本人 | 仅可改自己（API 从 session 取 userId） |
| SEC-13 | system_admin | 审核任务 / 创建项目等业务操作 | 任意业务资源 | 403（system_admin 仅运维权限，无 `task:review` / `project:create` 等业务权限码，不再超管短路） |
| SEC-14 | project_owner | 配置审核人覆盖 | 本人项目 | 放行（owner 权限） |
| SEC-15 | project_manager | 配置审核人覆盖 | 本人项目 | 403（仅 owner/admin 可配 reviewer） |
| SEC-16 | dept_leader | 为上级部门创建用户 | 上级部门 | 403（仅可为本部门及下级创建） |
| SEC-17 | member | 归档项目 | 本人参与的项目 | 403（仅 owner/admin 可归档） |
| SEC-18 | member | 修改项目成员角色 | 本人参与的项目 | 403（仅 owner/admin 可改角色） |
| SEC-19 | dept_leader | 删除部门（有成员） | 本部门 | 400（前置校验拒绝） |
| SEC-20 | member | 查看操作日志 | — | 403（缺 logs:view 权限） |
| SEC-21 | member（非 owner） | 审核任务（approve/reject pending_approval） | 非本项目 owner | 403（仅项目 owner 可审核，FR-TASK-021） |
| SEC-22 | member | 越权直接流转 pending_approval 任务 | 待审核状态 | 不可流转（必须 owner 审核通过才转 unplanned/pending） |
| SEC-23 | 关联项目成员 | 流转关联项目下的任务 | 关联项目（非主项目） | 403（关联项目只读，流转仅在主项目，FR-TASK-024） |
| SEC-24 | member（非 owner） | 添加项目成员 | 本人参与的项目 | 403（仅 owner/manager 可添加，FR-PROJ-008） |
| SEC-25 | member | 变更项目负责人 | 本人参与的项目 | 403（仅当前 owner/dept_leader/admin 可变更，FR-PROJ-014） |
| SEC-26 | dept_leader | 审批非下属 member 的项目申请 | 非直属下级 | 403（仅申请人直属 leader 可审批，FR-PROJ-013） |
| SEC-27 | member（非 assignee） | 更新任务进度 / 工时 | 非本人负责的任务 | 403（仅任务 assignee 可更新进度，FR-TASK-023） |

### 11.4 AI 自动生成产出物（评审跳过）

> 以下产出物在 PRD 评审阶段**不需要人工填写**，由 AI 在实现阶段从 PRD 其他章节推导生成。审阅者仅需确认 PRD 自身（§1~§8 + §11.3）完整即可。

| 产出物 | 推导来源 | 生成时点 | 说明 |
| --- | --- | --- | --- |
| Migration SQL（建表/改表） | §6.1 Prisma schema | 实现阶段 | 从 schema 直接生成迁移 DDL |
| API 入参/出参 body 详情 | §6.1 schema + §7 FR 字段属性表 | 实现阶段 | 路径 + 权限码由人审确定，body schema 由 AI 推导 |
| TypeScript 类型定义 | §6.1 schema + §6.4 枚举 | 实现阶段 | Prisma schema → Prisma Client types |
| 前端页面骨架 | §2.3 页面-FR 映射 + §7 FR UI/UX 描述 | 实现阶段 | 页面路由 + 布局框架 + 组件组合 |
| 单元测试用例 | §7 AC（Gherkin Scenario） + §11.3 安全矩阵 | 实现阶段 | Given-When-Then → Vitest 测试代码 |
| 集成测试（API） | §7 FR 接口声明 + §4.3 统一响应契约 | 实现阶段 | API 请求 → 断言响应 code/data/message |
| 用户手册 / 操作说明 | §2.4 业务流程图 + §7 UI/UX 描述 | 交付阶段 | 从流程 + 页面截图推导操作步骤 |
| Storybook 组件文档 | §5.2 组件规范 + 设计规范文档 §组件 | 实现阶段 | 每类组件 × 变体 × 尺寸 × 9 态 |

> 以上产出物在 AI 生成后应回写到项目文档目录，但不进入 PRD 正文，保持 PRD 为单一事实来源。

---

> **文档版本**: v3.0 | **作者**: 王青云 | **创建日期**: 2026-06-16
>
> 本 PRD 采用 AI-PRD 方法论编写：三级 ID 串联全文、契约层分离单一信源、RICE 论证优先级、每个 FR 含 Mental Model + Gherkin AC + UI/UX（字段属性表 + 9 态）+ Failure Mode Tree + DoD、安全/越权矩阵集中、§4.7 AI 防幻觉护栏。随代码交付持续演进。

---
