# Workbit 前端设计规范

## 项目定位
AI-Native 团队协作项目管理工具，风格参考 `docs/design-reference.jpg`（深色主题看板界面）

## 设计哲学：Industrial Serenity（工业宁静）

### 视觉特征
- **背景**：深灰/近黑 `#0f1117` → `#1a1d26`（主内容区）
- **侧边栏**：更深的 `#0a0c12`，微妙的右侧 1px 边框 `#1e2130`
- **卡片**：圆角 `12px`，背景 `#1a1d26`，边框 `#252833`，悬浮时提升阴影
- **强调色**：蓝紫渐变 `#6366f1 → #8b5cf6`（按钮、活跃状态、链接）
- **辅助色**：绿色 `#22c55e`（完成）、黄色 `#eab308`（进行中）、红色 `#ef4444`（紧急/Block）
- **文字**：主白色 `#f1f5f9`，次要 `#94a3b8`，禁用 `#64748b`
- **字体**：无衬线，系统字体栈（Geist/Inter 通过 Next.js 默认），`font-mono` 用于代码/ID

### 排版
- 页面标题：`text-2xl font-bold`
- 区块标题：`text-lg font-semibold`
- 正文：`text-sm`；次要文字：`text-xs`
- 行高：宽松，`leading-relaxed` 用于正文，`leading-tight` 用于标题

### 间距
- 页面边距：`p-6`（24px）
- 卡片内边距：`p-4`（16px）
- 元素间距：`gap-4`（16px）或 `gap-6`（24px）
- 紧凑模式（表格/列表）：`p-3`（12px）

### 组件风格
- **按钮**：圆角 `8px`，`px-4 py-2`，`text-sm`，`font-medium`，悬浮时微缩放 `hover:scale-[1.02]`
- **输入框**：背景 `#252833`，边框 `#333847`，`focus:border-indigo-500`
- **徽章**（状态/标签）：圆角 `9999px`，`px-2.5 py-0.5`，`text-xs font-medium`
- **表格**：行高 `h-12`，悬停 `hover:bg-white/5`
- **看板列**：宽度 `320px`，背景 `#13151f`，圆角 `12px`，`gap-3`

### 动效
- 页面切换：`transition-all duration-300`
- 卡片悬浮：`hover:shadow-lg hover:border-indigo-500/30`
- 看板拖拽：`transition-transform duration-200`
- 按钮按压：`active:scale-95`

### 参考图片关键提取
- 深色主题，整体幽暗但不压抑
- 紫色作为唯一强调色贯穿全局
- 卡片有明显的阴影层次
- 图标线性风格，轻量
- 信息密度高但不拥挤（宽松的 padding）

## 待实现页面清单

### P0 — 核心功能
1. `/projects/[id]/board` — 看板拖拽视图（react-beautiful-dnd 或 @dnd-kit/sortable）
2. `/projects/[id]/timeline` — 时间线甘特图
3. `/projects/[id]/stats` — 项目统计仪表盘

### P1 — 组织架构完善
4. `/org/departments/[id]` — 部门详情
5. `/org/departments/new` — 新建部门
6. `/org/users/[id]` — 用户详情
7. `/org/users/invite` — 邀请用户
8. `/org/roles` — 角色管理

### P2 — 项目子页面
9. `/projects/[id]/settings` — 项目设置
10. `/projects/templates` — 项目模板
11. `/projects/archived` — 已归档项目

### P3 — 任务/分析/设置
12. `/tasks/templates` — 任务模板
13. `/analytics/projects` — 项目分析
14. `/analytics/team` — 团队分析
15. `/analytics/export` — 导出报告
16. `/settings/*` — 系统设置（产品线/标签/模板/系统）

## 技术约束
- Next.js 14 App Router + Tailwind CSS
- 所有新页面必须遵循上述设计规范
- 复用已有组件（`components/layout/`、`components/task/`、`components/project/`）
- 使用 `@radix-ui` 的 Dialog、DropdownMenu、Tabs 等无样式组件
- 图标使用 `lucide-react`

## 执行顺序
按照 P0 → P1 → P2 → P3 顺序实现，每完成一个页面自行验证 `npm run build` 是否通过。
