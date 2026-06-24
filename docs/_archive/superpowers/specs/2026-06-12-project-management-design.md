> ⚠️ **SUPERSEDED（2026-06-24）**：本文件已被 [docs/specs/workbit-prd.md](../../../specs/workbit-prd.md)（PRD v4.5）取代，仅作历史归档，**勿作为实现依据**。

# 企业内部项目管理系统 — 设计规格文档

> 版本：v1.0 | 日期：2026-06-12 | 作者：王青云

---

## 1. 项目概述

### 1.1 目标

构建公司内部团队使用的项目管理和任务管理 Web 应用，支撑日常项目协作、任务跟踪、复盘统计。

### 1.2 核心能力

- 自建组织架构管理（部门、用户、层级关系）
- RBAC 角色权限 + 组织架构数据权限（上级可见下级数据、跨层级指派）
- 项目管理（创建、成员、审核人配置、产品线标签、归档/恢复）
- 任务管理（7 状态机、审核门禁、子任务、协作人、看板拖拽、文件附件、工时预估/实际）
- 工作台（权限驱动的个人数据聚合看板）
- 日历视图（多维度着色筛选）
- 复盘统计（个人/项目/团队三维 + 周报/月报 + 数据导出）
- 站内通知 + 飞书消息推送（用户级偏好配置）
- 操作日志（审计哈希链预留）

### 1.3 部署策略

- 第一阶段：公司内网部署（PostgreSQL + Redis + 本地文件存储）
- 第二阶段：功能稳定后迁移到云服务器
- 第三阶段：开发微信小程序移动端（复用 API）

---

## 2. 技术栈

| 层 | 选型 | 说明 |
|---|------|------|
| 前端框架 | Next.js 14 (App Router) | React SSR + API Routes 全栈 |
| UI | Tailwind CSS | 响应式 PC/平板/手机 |
| ORM | Prisma | PostgreSQL 数据操作 |
| 数据库 | PostgreSQL 15 | 主数据库 |
| 缓存 | Redis 7 | Session 缓存 + Dashboard 聚合缓存 |
| 认证 | NextAuth.js + JWT | 自建登录，预留飞书 SSO |
| 文件存储 | 本地磁盘 | 内网部署，按日期分目录 |
| 消息推送 | 飞书开放平台 API | Webhook 推送通知 |
| PWA | next-pwa | 移动端离线支持 |

---

## 3. 功能架构（9 模块）

```
┌─────────────────────────────────────────────────────────┐
│                      浏览器 (Browser)                      │
│           PC / 平板 / 手机（响应式 + PWA）                 │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│  │ 📊 工作台 │ │ 🏢 组织  │ │ 📁 项目  │ │ ✅ 任务  │  │
│  │ Dashboard│ │  架构管理 │ │  管理    │ │  管理    │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│  │ 📅 日历  │ │ 📝 复盘  │ │ 📢 通知  │ │ ⚙️ 系统  │  │
│  │   视图   │ │   统计   │ │   推送   │ │   设置   │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │
│  ┌──────────┐                                          │
│  │ 📋 操作  │                                          │
│  │   日志   │                                          │
│  └──────────┘                                          │
│                                                         │
├─────────────────────────────────────────────────────────┤
│              Next.js (App Router + API Routes)             │
├─────────────────────────────────────────────────────────┤
│              Prisma ORM                                   │
├─────────────────────────────────────────────────────────┤
│         PostgreSQL 15          Redis 7                    │
└─────────────────────────────────────────────────────────┘
```

对外集成：飞书开放平台（消息推送 Webhook）

---

## 4. 数据模型（18 张表，5 域）

### 4.1 组织架构域

**Department 部门**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| name | String | 部门名称 |
| parentId | UUID? | 父部门，自引用 |
| path | String | 物化路径，如 `/1/3/15`，用于高效下级查询 |
| level | Int | 层级深度，根为 0 |
| sort | Int | 排序序号 |
| createdAt | DateTime | |

**User 用户**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| name | String | 姓名 |
| email | String | 邮箱（登录账号） |
| phone | String? | 手机号 |
| departmentId | UUID? | 所属部门 |
| position | String? | 职位 |
| passwordHash | String | 密码哈希 |
| status | Enum | active / disabled |
| avatar | String? | 头像 URL |
| createdAt | DateTime | |

### 4.2 权限域

**Role 角色**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| name | String | 角色名称 |
| code | Enum | system_admin / dept_leader / project_owner / team_leader / member |

**UserRole 用户-角色**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| userId | UUID | FK → User |
| roleId | UUID | FK → Role |

**Permission 权限项**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| name | String | 权限名称 |
| code | String | 权限编码，如 `task:create` `project:delete` |
| description | String? | |

**RolePermission 角色-权限**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| roleId | UUID | FK → Role |
| permissionId | UUID | FK → Permission |

### 4.3 项目域

**ProductLine 产品线**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| name | String | 产品线名称 |
| description | String? | |
| sort | Int | 排序 |
| createdAt | DateTime | |

**Project 项目**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| name | String | 项目名称 |
| description | String? | |
| leaderId | UUID | FK → User，项目负责人 |
| productLineId | UUID? | FK → ProductLine |
| startDate | DateTime? | |
| endDate | DateTime? | |
| status | Enum | active / archived / completed |
| createdAt | DateTime | |

**ProjectMember 项目成员**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| projectId | UUID | FK → Project |
| userId | UUID | FK → User |
| role | Enum | owner / manager / member |
| joinedAt | DateTime | |

**ProjectReviewerConfig 项目审核人配置**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| projectId | UUID | FK → Project |
| memberId | UUID | FK → User，被审核的成员 |
| reviewerId | UUID | FK → User，指定的审核人 |

> 覆盖规则：项目负责人可为特定成员指定审核人，未配置则默认走组织架构直属上级。

### 4.4 任务域

**Task 任务**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| projectId | UUID | FK → Project |
| parentTaskId | UUID? | 自引用，子任务（仅一层） |
| title | String | 任务标题 |
| description | String? | |
| status | Enum | unplanned / pending / in_progress / in_review / completed / rejected / cancelled |
| priority | Enum? | low / medium / high / urgent |
| assigneeId | UUID? | FK → User，负责人 |
| creatorId | UUID | FK → User，创建人 |
| reviewerId | UUID? | FK → User，审核人（自动计算或手动指定） |
| estimatedHours | Float? | 预估工时 |
| actualHours | Float? | 实际工时 |
| startDate | DateTime? | 计划开始日期 |
| dueDate | DateTime? | 截止日期 |
| sortOrder | Float | 看板同列排序（插入取中值） |
| completedAt | DateTime? | 完成时间 |
| cancelledAt | DateTime? | 取消时间 |
| cancelReason | String? | 取消原因 |
| createdAt | DateTime | |

**TaskCollaborator 任务协作人**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| taskId | UUID | FK → Task |
| userId | UUID | FK → User |
| addedAt | DateTime | |

**TaskReview 审核记录**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| taskId | UUID | FK → Task |
| reviewerId | UUID | FK → User |
| action | Enum | approve / reject |
| comment | String? | 审核意见（驳回时必填） |
| createdAt | DateTime | |

### 4.5 通用服务域

**Notification 通知**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| userId | UUID | FK → User |
| type | Enum | assign / review_request / review_result / collaborator_added / deadline_reminder / task_cancelled |
| title | String | |
| content | String | |
| isRead | Boolean | 默认 false |
| relatedEntityType | String? | project / task |
| relatedEntityId | UUID? | |
| sentVia | Enum | in_app / feishu |
| createdAt | DateTime | |

**UserNotificationPref 用户通知偏好**（新增 v3）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| userId | UUID | FK → User |
| notificationType | String | 对应 Notification.type |
| channel | Enum | in_app / feishu / both / none |

> 未配置时回退到 SystemConfig 全局默认。

**OperationLog 操作日志**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| userId | UUID | FK → User |
| action | String | 操作类型 |
| entityType | String | project / task / user / department |
| entityId | UUID | |
| detail | JSON | 变更前后差异 |
| prevHash | String? | 上一条日志的 SHA-256（v1 预留，v2 启用哈希链） |
| createdAt | DateTime | |

**File 文件**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| filename | String | 存储文件名 |
| originalName | String | 原始文件名 |
| size | Int | 字节数 |
| mimeType | String | |
| path | String | 存储路径（按日期分目录） |
| uploaderId | UUID | FK → User |
| relatedEntityType | String | task / project |
| relatedEntityId | UUID | |
| createdAt | DateTime | |

**SystemConfig 系统配置**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | PK |
| key | String | 配置键 |
| value | String | 配置值 |
| description | String? | |
| updatedAt | DateTime | |

---

## 5. 权限模型（3 层）

```
用户请求 → ① 功能权限检查 → ② 项目权限检查 → ③ 数据权限过滤 → 返回
```

### 5.1 功能权限（RBAC）

5 个内置角色：
- **系统管理员**：全部功能 + 全部数据
- **部门负责人**：本部门及下级部门数据 + 跨层级指派
- **项目负责人**：负责项目的全部管理权限
- **组长**：组内成员的任务审核 + 组内数据可见
- **普通成员**：个人数据 + 被分配/参与的任务

### 5.2 项目权限

项目内角色（ProjectMember.role）：
- **Owner**：项目全权限（编辑、成员管理、审核人配置、归档）
- **Manager**：成员管理、任务管理（不可归档和删项目）
- **Member**：查看、创建/编辑任务

### 5.3 数据权限过滤规则

- **普通成员**：仅看自己负责/参与/协作的任务
- **组长**：本组 + 下级组所有成员的任务
- **部门负责人**：本部门 + 所有下级部门的全部数据
- **系统管理员**：全部数据

跨层级指派：任务指派不限制直属下级——只要指派人在组织架构中高于被指派人（Department.path 前缀匹配），且拥有对应功能权限即可。

---

## 6. 任务状态机（7 状态）

```
                 ┌──────────────────────────┐
                 │        🚫 已取消          │
                 │        cancelled         │
                 └──────────────────────────┘
                     ↑           ↑        ↑
                【取消任务】  【取消任务】 【取消任务】
                     ↑           ↑        ↑
未排期 ──分配/认领──→ 待处理 ──执行──→ 进行中 ──点击完成任务──→ 待审核
unplanned           pending           in_progress            in_review
                                                              ↓
                                        ┌─────────────────────┴──────┐
                                        ↓                             ↓
                                    ✅ 已完成                     ❌ 已驳回
                                    completed                     rejected
                                                                     ↓
                                                            【重启任务】
                                                                     ↓
                                                                  进行中
```

### 6.1 状态转换规则

| 当前状态 | 目标状态 | 操作按钮 | 操作者 | 约束 |
|----------|----------|----------|--------|------|
| unplanned | pending | 分配 / 认领 | 上级/组长/成员本人 | 跨层级指派 |
| pending | in_progress | 执行 | 任务负责人 | |
| in_progress | in_review | 点击完成任务 | 任务负责人 | 填写实际工时 |
| in_review | completed | 审核通过 | 审核人 | |
| in_review | rejected | 驳回 | 审核人 | 驳回意见必填 |
| rejected | in_progress | 重启任务 | 任务负责人 | |
| unplanned/pending/in_progress | cancelled | 取消任务 | 负责人/上级/管理员 | in_review/completed 不可取消 |

### 6.2 审核人确定规则

1. 优先取 ProjectReviewerConfig.reviewerId（项目级覆盖配置）
2. 未配置则取组织架构直属上级（Department.path 向上查找最近上级）
3. reassign 后 reviewerId 按新 assignee 的审核链路重新计算

---

## 7. 页面路由结构（7 组 30+ 路由）

### 7.1 导航分组

**📊 工作台**
| 路由 | 说明 |
|------|------|
| /dashboard | 我的工作台首页（待办/任务/审核/项目/动态） |

**🏢 组织架构**
| 路由 | 说明 |
|------|------|
| /org | 部门树 + 人员列表 |
| /org/departments/[id] | 部门详情/编辑 |
| /org/departments/new | 新建部门 |
| /org/users/[id] | 人员详情/编辑/角色分配 |
| /org/users/invite | 邀请/新增人员 |
| /org/roles | 角色与权限配置（管理员） |

**📁 项目**
| 路由 | 说明 |
|------|------|
| /projects | 项目列表（卡片/列表双视图） |
| /projects/new | 创建项目（支持从模板） |
| /projects/[id] | 项目详情总览 |
| /projects/[id]/board | 任务看板（按状态分列拖拽） |
| /projects/[id]/timeline | 时间线/甘特图 |
| /projects/[id]/tasks/new | 创建任务 |
| /projects/[id]/stats | 项目统计 |
| /projects/[id]/settings | 项目设置 |
| /projects/templates | 项目模板库 |
| /projects/archived | 已归档项目 |

**✅ 任务**
| 路由 | 说明 |
|------|------|
| /tasks | 全局任务列表（高级筛选 + 搜索） |
| /tasks/[id] | 任务详情 |
| /tasks/templates | 任务模板库 |

**📅 日历**
| 路由 | 说明 |
|------|------|
| /calendar | 全局日历（月/周/日） |

**📝 复盘统计**
| 路由 | 说明 |
|------|------|
| /analytics | 个人效率分析 |
| /analytics/projects | 项目维度统计 |
| /analytics/team | 团队统计（管理者） |
| /analytics/reports/weekly | 周报生成 |
| /analytics/reports/monthly | 月报生成 |
| /analytics/export | 数据导出 |

**⚙️ 系统**
| 路由 | 说明 |
|------|------|
| /notifications | 消息中心 |
| /settings/product-lines | 产品线管理 |
| /settings/tags | 标签管理 |
| /settings/templates | 模板配置 |
| /settings/system | 全局配置 |
| /logs | 操作日志 |
| /login | 登录页 |
| /profile | 个人资料/密码/通知偏好 |

### 7.2 移动端适配

- **手机（<768px）**：底部 Tab Bar（工作台/项目/任务/日历/我的），单列卡片流，看板横向滑动
- **PC/平板（≥768px）**：左侧固定侧边栏，表格视图+筛选面板，看板多列拖拽

---

## 8. API 设计（90 接口，/api/v1）

### 8.1 设计约定

- Base URL: `/api/v1`
- 认证: JWT Bearer Token，7 天有效期，Redis 缓存 session
- 成功响应: `{ code: 0, data: {...}, message: "ok" }`
- 分页: `{ list, total, page, pageSize }`，默认 20 条，最大 100 条
- 部分更新: `PATCH`；全量替换: `PUT`
- 乐观锁: 状态流转接口使用 `WHERE id=? AND status=?` 防并发
- 轻量返回: 列表接口支持 `?fields=id,name` 参数

### 8.2 接口分组

| 分组 | 接口数 | 说明 |
|------|--------|------|
| 运维 | 2 | GET /health, GET /ready |
| 全局搜索 | 1 | GET /search?q=&type= |
| 认证 | 4 | login, logout, me, password |
| 组织架构 | 13 | departments(5) + users(5) + roles(3) |
| 项目 | 15 | CRUD + members + reviewers + templates + stats + restore |
| 任务 | 25 | CRUD + 状态流转(10) + subtasks + collaborators + reviews + templates + move |
| 工作台 | 3 | overview, my-tasks, review-queue |
| 日历 | 1 | GET /calendar/events |
| 复盘统计 | 6 | personal, projects, team, weekly, monthly, export |
| 通知+文件+系统 | 20 | notifications(4) + files(4) + product-lines(4) + tags(4) + configs(2) + logs(1) + profile(3) |

### 8.3 任务状态流转接口

| 接口 | 转换 | 操作者 |
|------|------|--------|
| POST /tasks/:id/assign | unplanned → pending | 组长/上级 |
| POST /tasks/:id/claim | unplanned → pending | 项目成员 |
| POST /tasks/:id/start | pending → in_progress | 任务负责人 |
| POST /tasks/:id/submit | in_progress → in_review | 任务负责人 |
| POST /tasks/:id/approve | in_review → completed | 审核人 |
| POST /tasks/:id/reject | in_review → rejected | 审核人 |
| POST /tasks/:id/restart | rejected → in_progress | 任务负责人 |
| POST /tasks/:id/cancel | → cancelled | 负责人/上级 |
| POST /tasks/:id/reassign | 更换负责人 | 组长/上级 |
| PATCH /tasks/:id/move | 看板拖拽 | 项目成员 |

---

## 9. 通知设计

### 9.1 触发点（7 个场景）

| 场景 | 接收人 | 渠道 |
|------|--------|------|
| 分配/认领任务 | 被指派人 | 站内 + 飞书 |
| 提交审核 | 审核人 | 站内 + 飞书 |
| 审核通过 | 任务负责人 | 站内 + 飞书 |
| 驳回 | 任务负责人（附驳回原因） | 站内 + 飞书 |
| 取消任务 | 任务负责人 + 协作人 | 站内 + 飞书 |
| 添加协作人 | 被添加的协作人 | 站内 + 飞书 |
| 任务即将到期 | 任务负责人 | 站内 + 飞书（到期前 24h/1h） |

### 9.2 通知偏好

用户可在 `/profile` 页面逐类型配置渠道：站内/飞书/两者/无。未配置时回退到系统全局默认设置。

---

## 10. 部署计划

### 第一阶段（v1.0）— 内网部署

- Next.js 构建 + Node.js 运行
- PostgreSQL 15 + Redis 7 本地部署
- 文件存储在服务器本地磁盘
- 自建登录，不接入飞书 SSO
- 飞书 Webhook 仅做消息推送

### 第二阶段 — 云部署

- 迁移到云服务器
- 文件存储切换为 OSS/S3
- 接入飞书 SSO 登录

### 第三阶段 — 小程序

- 开发微信小程序移动端
- 复用 `/api/v1` 接口
- 如需要可升级 `/api/v2`（v1 保持 6 个月共存）

---

## 11. 验收标准（AC）

### 组织架构
- [ ] 管理员可创建/编辑/删除部门，部门树正确展示层级
- [ ] 管理员可创建/编辑/停用用户，分配角色
- [ ] 管理员可配置角色权限

### 权限
- [ ] 上级可查看下级数据，同级互相不可见
- [ ] 跨层级指派：上级可将任务指派给组织架构中任意下级
- [ ] 无权限用户访问受限页面时返回 403

### 项目
- [ ] 创建项目时可从模板预填信息
- [ ] 项目归档后不可新增任务，支持恢复
- [ ] 项目审核人配置生效：指定审核人 > 组织架构上级

### 任务
- [ ] 7 状态机所有转换正确执行，非法转换返回 409
- [ ] 看板拖拽排序正确，刷新后保持
- [ ] 审核通过/驳回记录存入 TaskReview，驳回意见必填
- [ ] 驳回后可重启，审核历史保留
- [ ] 取消任务后状态不可逆，通知正确发送
- [ ] 重新分配后审核人按新负责人重算

### 通知
- [ ] 7 个场景的通知正确发送（站内 + 飞书）
- [ ] 用户可配置逐类型通知渠道偏好
- [ ] 未配置偏好时回退到全局默认

### 复盘统计
- [ ] 个人/项目/团队统计数据准确
- [ ] 周报/月报正确汇总
- [ ] Excel/CSV 导出格式正确
- [ ] 已取消任务不计入完成率

### 移动端
- [ ] 手机端底部 Tab Bar 导航正常
- [ ] 看板横向滑动切换状态列
- [ ] 列表页单列卡片流

---

## 附录 A：设计文件列表

| 文件 | 版本 | 说明 |
|------|------|------|
| architecture-v2.html | v2 | 功能架构（9 模块） |
| data-model-v3.html | v3 | 数据模型（18 表） |
| permission-model-v2.html | v2 | 权限模型（3 层） |
| task-state-machine-v3.html | v3 | 任务状态机（7 状态） |
| pages-routes-v2.html | v2 | 页面路由（30+ 路由） |
| api-design-v2.html | v2 | API 接口（90 端点） |

---

## 附录 B：术语对照

| 中文 | 英文/数据库值 | 说明 |
|------|-------------|------|
| 未排期 | unplanned | 未分配/未被认领的初始状态 |
| 待处理 | pending | 已分配但未开始 |
| 进行中 | in_progress | 正在执行 |
| 待审核 | in_review | 提交审核等待结果 |
| 已完成 | completed | 审核通过 |
| 已驳回 | rejected | 审核不通过 |
| 已取消 | cancelled | 需求变更/项目暂停取消 |
| 系统管理员 | system_admin | 最高权限 |
| 部门负责人 | dept_leader | 部门级管理 |
| 项目负责人 | project_owner | ProjectMember.role=owner |
| 组长 | team_leader | 组级审核 |
| 普通成员 | member | 个人数据权限 |
