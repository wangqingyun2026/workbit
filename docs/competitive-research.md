# Workbit 开源竞品调研报告

> 调研日期: 2026-07-20 | 调研方式: WebSearch (GitHub 页面抓取受限，数据来源为搜索摘要 + 技术博客横评)

---

## 一、核心竞品矩阵

| 维度 | **Plane** | **Worklenz** | **Huly** | **OpenProject** | **Taiga** | **Leantime** | **Focalboard** |
|------|-----------|-------------|----------|-----------------|-----------|--------------|---------------|
| **GitHub Stars** | 30k+ | 4k+ | 15k+ | 10k+ | 7k+ | 5k+ | 22k+ |
| **许可证** | AGPL-3.0 | AGPL-3.0 | EPL-2.0 | GPL-3.0 | MPL-2.0 | AGPL-3.0 | Apache-2.0 |
| **技术栈** | Next.js+Python | Angular+Node | TypeScript 全栈 | Ruby+Angular | Python+Angular | PHP+JS | Go+React |
| **自托管** | ✅ Docker | ✅ Docker | ✅ Docker | ✅ Docker | ✅ Docker | ✅ Docker | ✅ Docker |
| **任务看板** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **多视图(日历/甘特)** | ✅ 日历+甘特 | ✅ 甘特 | ✅ 日历 | ✅ 甘特 | ✅ 甘特 | ✅ 甘特 | ✅ 日历+画廊 |
| **组织层级** | ⚠️ 工作区/项目二级 | ⚠️ 团队/项目二级 | ⚠️ 工作区/项目二级 | ✅ 多级层级 | ⚠️ 项目级角色 | ⚠️ 公司/项目二级 | ❌ 仅看板 |
| **RBAC** | ⚠️ 3 角色 | ⚠️ 基础角色 | ⚠️ 基础角色 | ✅ 细粒度 | ⚠️ 4 角色 | ⚠️ 5 角色 | ⚠️ 3 角色 |
| **审批流** | ❌ | ❌ | ❌ | ⚠️ 工时审批 | ❌ | ❌ | ❌ |
| **审计日志** | ❌ | ❌ | ❌ | ⚠️ 基础 | ❌ | ❌ | ❌ |
| **通知集成** | Email+Slack | Email | Email+Slack | Email | Email | Email+Slack+Mattermost | ❌ |
| **飞书集成** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **中文支持** | ⚠️ 社区翻译 | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **API** | ✅ REST | ✅ REST | ✅ REST | ✅ REST | ✅ REST | ✅ REST | ✅ REST |
| **目标用户** | 中小研发团队 | 中小团队 | 研发团队 | 中大型企业 | 敏捷团队 | 中小企业 | 个人/小团队 |

> 标注：✅ 原生支持 · ⚠️ 有限/部分支持 · ❌ 不支持
>
> 来源：Plane.so Blog (2025.11)、OpenProject Blog (2026.02)、Softellion 横评 (2026)、NocoBase 选型指南 (2026.03)、Reddit r/selfhosted 社区讨论

---

## 二、各竞品概要

### Plane (makeplane/plane)

- **定位**：开源 Jira/Linear/Monday 替代品，2024-2026 增长最快的开源 PM 工具
- **优势**：Next.js 技术栈（与 Workbit 相同）、现代化 UI、Issues/Cycles/Modules/Pages 四维模型、活跃社区
- **劣势**：组织模型扁平（Workspace → Project 二级），无审批流，RBAC 粗粒度（Admin/Member/Guest 三种）
- **适用场景**：中小研发团队的项目追踪，类似 Linear 的使用体验

### Worklenz (Worklenz/worklenz)

- **定位**：一站式项目管理工具（含工时追踪、甘特图、资源管理）
- **优势**：功能全面（时间追踪 + 甘特 + 预算 + 报表）、AGPL-3.0 开源
- **劣势**：Angular 技术栈（与 Workbit 不同）、组织层级浅、无审批流、中文支持缺失
- **适用场景**：需要工时和资源管理的专业服务团队

### Huly (hcengineering/platform)

- **定位**：全-in-one 协作平台（项目管理 + 文档 + 聊天 + HR），替代 Linear+Notion+Slack
- **优势**：平台化设计、TypeScript 全栈、GitHub 集成、功能边界广
- **劣势**：部署复杂（需多个容器）、定位过宽导致单模块深度不足、无审批流
- **适用场景**：希望用一个工具替代多个 SaaS 的研发团队

### OpenProject (opf/openproject)

- **定位**：企业级开源项目管理（最成熟的竞品，2011 年至今）
- **优势**：多级组织层级、细粒度 RBAC、甘特图/敏捷/Scrum 多模式、企业级成熟度
- **劣势**：Ruby on Rails + Angular 技术栈（老旧）、UI 传统、部署重、无飞书集成
- **适用场景**：中大型企业的传统项目管理（建筑、制造、政务）

### Taiga

- **定位**：敏捷开发项目管理（Scrum + Kanban）
- **优势**：Python+Django 技术栈、Scrum 工具链完整（Epic/User Story/Sprint/Task）
- **劣势**：社区活跃度下降、组织层级弱、无审批流、仅适合纯敏捷团队
- **适用场景**：敏捷开发团队的 Sprint 管理

### Leantime

- **定位**：面向中小企业和非 PM 用户的轻量项目管理
- **优势**：PHP 技术栈易部署、内置目标管理和时间估算、5 角色 RBAC
- **劣势**：功能深度不足、看板/甘特较为基础、无审批流
- **适用场景**：不需要复杂 PM 流程的中小企业

### Focalboard (Mattermost 社区)

- **定位**：开源 Trello/Notion 替代品（Mattermost 生态）
- **优势**：Go+React 性能好、Kanban/Table/Calendar/Gallery 多视图、Apache-2.0 宽松许可证
- **劣势**：无组织层级、无 RBAC、无审批流、纯看板工具不是完整 PM
- **适用场景**：个人或小团队的任务看板

---

## 三、Workbit 差异化分析

### Workbit 独有且竞品缺失的能力

| 能力 | Workbit | 竞品现状 | 是否关键差异化 |
|------|---------|---------|--------------|
| **自建组织架构（物化路径树）** | ✅ 多级部门树 + 数据权限 | ❌ 所有竞品最多二级（工作区/项目） | 🔴 **核心差异** |
| **上级可见下级数据权限** | ✅ org-scope filter 强制执行 | ❌ 无等价实现 | 🔴 **核心差异** |
| **9 状态任务机 + 审核门禁** | ✅ 含 pending_approval/paused | ❌ 竞品通常 3-5 状态，无审核态 | 🟡 重要差异 |
| **三级项目审批链** | ✅ L1→L2→L3 去重塌缩 | ❌ 无等价实现 | 🟡 重要差异 |
| **哈希链审计日志** | ✅ SHA-256 防篡改验证 | ❌ 仅 OpenProject 有基础日志 | 🟡 重要差异 |
| **22 权限码细粒度 RBAC** | ✅ 5 角色 × 22 码矩阵 | ⚠️ 竞品通常 3-4 角色，无权限码体系 | 🟢 加分项 |
| **飞书消息推送** | ✅ 原生集成 + 用户级通知偏好 | ❌ 全部不支持 | 🟢 加分项 |
| **国密密码体系兼容基础** | ✅ bcryptjs + 架构预留 | ❌ 全部不支持 | 🟢 加分项 |

### 与竞品持平的基础能力

以下能力竞品普遍具备，Workbit 不构成差异化优势：
- 项目 CRUD、任务 CRUD、看板拖拽（@dnd-kit）
- 子任务、标签、文件附件、全局搜索
- 日历视图（月/周/日）、个人/项目/团队统计
- REST API、个人资料管理

---

## 四、是否在重复造轮子？

**结论：不是。** Workbit 在三个维度上有结构性的存在理由：

### 1. 组织架构深度（结构性差异，非功能增量）

竞品的"工作区/项目"扁平模型无法满足以下场景：
- 部门负责人需要看到下属所有部门的项目和任务（org-scope filter）
- 审批人需要按组织树向上回溯（L1 直属负责人 → L2 上级 → L3 公司最高负责人）
- 跨部门指派需要校验目标用户在可管理范围内（canAssignTo）

这不是"功能不够多"的问题，是**数据模型层面**的根本不同——Workbit 的物化路径树（`Department.path`）是一种自包含的层级权限模型，竞品要补齐这个能力需要重构核心数据模型。

### 2. 审批流 + 状态机（中国企业刚需）

竞品的任务状态机是线性的（todo → doing → done），Workbit 的 9 态含审核门禁：
- `pending_approval` 态阻断任务流转，必须审核人通过/驳回
- `paused` 态暂停计时和进度计算
- 三级项目审批链在创建阶段就介入

这套模型映射的是中国企业的管理实践：任务完成不等于工作结束，需要审核确认。开源竞品无一实现等价机制。

### 3. 合规能力（竞品完全不考虑的维度）

- 哈希链审计日志（SHA-256 防篡改，`verifyAuditChain()` 可检测任何篡改）
- 国密算法架构预留（SM2/SM3/SM4，政务场景密评刚需）
- 等保合规基础（操作全量留痕、权限最小化、数据分级）

---

## 五、风险与建议

### 短期风险

| 风险 | 等级 | 应对 |
|------|------|------|
| Plane 补齐组织层级 | 🟡 中 | Plane 技术栈与 Workbit 相同（Next.js），如果其 Roadmap 加入多级层级，差异化窗口收窄。建议持续关注 Plane Releases |
| 功能范围过大导致质量稀释 | 🟡 中 | 严格按模块顺序逐个收口，每个模块完成 4 项 AC 再进入下一模块 |

### 中长期建议

- **v1.0**：继续自研，组织架构 + 审批流 + 审计是 Workbit 的护城河，竞品短期内无法复制
- **v1.1+**：评估是否复用 Plane 的 Issues/Kanban UI 组件（注意 AGPL-3.0 合规，不可直接引入代码，可参考交互模式）
- **长期**：如果 Plane/Huly 补齐了组织层级模型，重新评估自研 vs 二次开发 vs 迁移

### 开源策略参考

Workbit 自身作为内部工具的定位是合理的。如果有朝一日考虑开源：
- **优势**：组织架构 + 审批流 + 飞书集成 = 中国市场独特卖点
- **劣势**：生态薄弱（无插件市场、无社区贡献者）
- **建议**：先在内部打磨到生产级，再评估开源策略

---

## 六、信息来源

| 来源 | URL | 日期 |
|------|-----|------|
| Plane.so - Top 6 Open Source PM Tools 2026 | https://plane.so/blog/top-6-open-source-project-management-software-in-2026 | 2025.11 |
| OpenProject - Top 5 Open Source PM Software 2026 | https://www.openproject.org/blog/top-5-open-source-project-management-software-2026/ | 2026.02 |
| Softellion - Comparison of Open-Source PM Solutions | https://www.softellion.com/en/blog/project-management-tools-comparison | 2026 |
| NocoBase - Open Source PM Tool Selection Guide 2026 | https://dev.to/nocobase/open-source-project-management-tool-selection-guide-2026-edition-4go5 | 2026.03 |
| Plane GitHub | https://github.com/makeplane/plane | — |
| Worklenz GitHub | https://github.com/Worklenz/worklenz | — |
| Huly GitHub | https://github.com/hcengineering/platform | — |
| OpenProject GitHub | https://github.com/opf/openproject | — |
| Reddit r/selfhosted | https://www.reddit.com/r/selfhosted/ | 2025-2026 |
