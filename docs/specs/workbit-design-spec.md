# Workbit 设计规范（Design System）

> **配套文档**：[Workbit PRD](./workbit-prd.md)。本规范是 UI 实现的单一信源——PRD 各 FR 的 UI/UX 描述只引用本规范的令牌与组件，不重复定义。
> **可枚举原则**：所有令牌给具体值（hex/px），组件给「变体 × 尺寸 × 状态」，状态列全 9 态。AI 据此可产出风格统一的高保真原型与前端 HTML，无需猜测。
> **单一信源约束**：业务**状态/优先级语义色**以 PRD §6.4 枚举定义表为唯一来源（DB 值 → hex → Tailwind），本规范不重复定义，仅在组件中引用。
> **版本**：v1.0 · 2026-06-16 · 适用 Next.js 14 + Tailwind CSS。

---

## 1. 设计基调

- **风格关键词**：Industrial Serenity（工业宁静）——深色主题、高信息密度、蓝紫单一强调色贯穿。
- **设计哲学**：整体幽暗但不压抑；卡片有清晰阴影层次；图标线性轻量；强调色克制，仅用于主操作与焦点。
- **参考产品**：Linear（信息密度、键盘优先）/ Notion（层次与留白）。
- **主题**：v1.0 仅深色主题；浅色主题预留 CSS 变量结构，本期不实现。

---

## 2. 色彩令牌

### 2.1 背景层级（由深到浅，建立纵深）

| 令牌 | 用途 | hex | Tailwind（自定义） |
| --- | --- | --- | --- |
| `--bg-base` | 页面主背景 | `#0f1117` | `bg-base` |
| `--bg-sidebar` | 侧边栏 | `#0a0c12` | `bg-sidebar` |
| `--bg-surface` | 卡片/面板 | `#1a1d26` | `bg-surface` |
| `--bg-raised` | 悬浮层（下拉/Popover） | `#232733` | `bg-raised` |
| `--bg-hover` | 行/项 hover 底色 | `#222632` | `bg-hover` |
| `--bg-overlay` | 模态遮罩 | `rgba(0,0,0,0.6)` | `bg-black/60` |

### 2.2 文字层级

| 令牌 | 用途 | hex |
| --- | --- | --- |
| `--text-primary` | 主文字/标题 | `#f1f5f9` |
| `--text-secondary` | 次要文字/说明 | `#94a3b8` |
| `--text-tertiary` | 弱化/占位/时间戳 | `#64748b` |
| `--text-disabled` | 禁用文字 | `#475569` |
| `--text-inverse` | 强调色按钮上的文字 | `#ffffff` |

### 2.3 强调色与语义色

| 令牌 | 用途 | hex | Tailwind |
| --- | --- | --- | --- |
| `--accent` | 主强调（主按钮/链接/选中） | `#6366f1` | `indigo-500` |
| `--accent-hover` | 主强调 hover | `#4f46e5` | `indigo-600` |
| `--accent-active` | 主强调 active | `#4338ca` | `indigo-700` |
| `--accent-subtle` | 强调色淡底（选中行/标签底） | `rgba(99,102,241,0.12)` | `indigo-500/12` |
| `--accent-2` | 辅助强调（渐变/图表第二色） | `#8b5cf6` | `violet-500` |
| `--success` | 成功 | `#22c55e` | `green-500` |
| `--warning` | 警告 | `#f59e0b` | `amber-500` |
| `--danger` | 危险/错误 | `#ef4444` | `red-500` |
| `--danger-hover` | 危险 hover | `#dc2626` | `red-600` |
| `--info` | 信息 | `#3b82f6` | `blue-500` |

> **业务状态色不在此定义**：任务状态（7 态）、优先级（4 级）、项目状态等语义色见 PRD §6.4 枚举定义表。组件（Tag/状态点/看板列头）直接引用 §6.4 的 hex/Tailwind。

### 2.4 边框与分隔

| 令牌 | 用途 | hex |
| --- | --- | --- |
| `--border-default` | 卡片/输入框边框 | `#2a2f3a` |
| `--border-strong` | 强分隔/选中边框 | `#3a4150` |
| `--border-focus` | 焦点环 | `#6366f1` |
| `--divider` | 列表分隔线 | `#22262f` |

---

## 3. 字体

- **字族（正文）**：`Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`
- **字族（等宽/数字/代码）**：`"JetBrains Mono", "SF Mono", monospace`（工时、ID、日志用）

### 3.1 字号阶梯

| 令牌 | px | line-height | 用途 |
| --- | --- | --- | --- |
| `text-xs` | 12 | 16 | 标签、徽标、表格次要信息 |
| `text-sm` | 13 | 20 | 表格正文、说明文字 |
| `text-base` | 14 | 22 | 默认正文 |
| `text-md` | 16 | 24 | 卡片标题、表单标签 |
| `text-lg` | 18 | 28 | 区块标题 |
| `text-xl` | 20 | 28 | 页面次级标题 |
| `text-2xl` | 24 | 32 | 页面主标题 |
| `text-3xl` | 30 | 38 | Dashboard 大数字 |

### 3.2 字重
`400` 常规正文 · `500` 强调正文/表单标签 · `600` 标题/按钮 · `700` 大数字/关键统计。

---

## 4. 间距与栅格

- **基准单位**：4px。间距阶梯：`0/4/8/12/16/20/24/32/40/48/64`（对应 Tailwind `0/1/2/3/4/5/6/8/10/12/16`）。
- **组件内边距**：按钮 `8×16`（sm `6×12`，lg `10×20`）；卡片 `20`；输入框 `8×12`；模态 `24`。
- **栅格**：12 列，列间距 `24px`，内容最大宽 `1280px`，页面左右留白 `≥24px`。
- **垂直节奏**：区块间距 `24~32`；表单字段行距 `16`；列表项 `12` 内边距。

---

## 5. 圆角 / 阴影 / 层级

### 5.1 圆角
| 令牌 | px | 用途 |
| --- | --- | --- |
| `rounded-sm` | 6 | 标签、徽标、输入框 |
| `rounded-md` | 8 | 按钮、下拉项 |
| `rounded-lg` | 12 | 卡片、模态、看板卡片 |
| `rounded-xl` | 16 | 大面板 |
| `rounded-full` | 9999 | 头像、状态点、开关 |

### 5.2 阴影（深色主题用低透明黑 + 微边框区分层次）
| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `shadow-sm` | `0 1px 2px rgba(0,0,0,0.3)` | 卡片静置 |
| `shadow-md` | `0 4px 12px rgba(0,0,0,0.35)` | 下拉、Popover、拖拽起浮 |
| `shadow-lg` | `0 8px 24px rgba(0,0,0,0.45)` | 模态、抽屉 |

### 5.3 z-index 层级
`基础内容 0` · `粘性表头 10` · `下拉/Popover 1000` · `抽屉 1100` · `模态遮罩 1200` · `Toast 1300`。

---

## 6. 布局与响应式

### 6.1 断点
| 名称 | 最小宽 | 典型设备 |
| --- | --- | --- |
| `sm` | 640 | 大手机/竖屏 |
| `md` | 768 | 平板 |
| `lg` | 1024 | 笔记本（主力） |
| `xl` | 1280 | 桌面 |
| `2xl` | 1536 | 大屏 |

### 6.2 框架尺寸
- **侧边栏**：展开 `240px`，收起 `64px`（仅图标）。
- **主内容区**：最大 `1280px` 居中，左右 `24px` 留白。
- **看板列**：宽 `320px`，列间距 `16px`，横向滚动。
- **抽屉**：右侧滑出，宽 `480px`（移动端全屏）。

### 6.3 响应式规则
- `< md`：侧边栏转抽屉式（汉堡触发）；表格转卡片列表；模态/抽屉全屏。
- `< lg`：看板可横滑；Dashboard 卡片网格 3 列 → 2 列 → 1 列。
- 触摸目标 `≥ 44×44px`。

---

## 7. 组件规范（变体 × 尺寸 × 状态）

> 所有组件默认覆盖 §9 通用 9 态。下表给出关键变体/尺寸与差异化样式。

**实现库**：组件采用 **shadcn/ui**（Radix UI 源码模式），源码落 `src/components/ui/`，按需 `npx shadcn@latest add <component>` 生成。视觉令牌仍以本规范 §2~§5 为唯一来源——shadcn 语义 token（`--background`/`--card`/`--primary`/`--border` 等）已在 `src/app/globals.css` 的 `@theme inline` 映射到本规范 §2 令牌值。业务状态色（任务/项目/优先级）不进 shadcn 语义名，按 §7.7 + PRD §6.4 取色（`--task-*` 变量）。

### 7.1 按钮 Button
| 变体 | 默认 | hover | active | disabled |
| --- | --- | --- | --- | --- |
| 主 primary | 底 `--accent` 文字 `#fff` | 底 `--accent-hover` | 底 `--accent-active` | 底 `#3730a3`@50% 文字 `--text-disabled`，`cursor-not-allowed` |
| 次 secondary | 透明底 + `--border-default` 文字 `--text-primary` | 底 `--bg-hover` | 边框 `--border-strong` | 文字/边框降至 disabled |
| 文字 ghost | 透明 文字 `--text-secondary` | 文字 `--text-primary` + 底 `--bg-hover` | — | 文字 disabled |
| 危险 danger | 底 `--danger` 文字 `#fff` | 底 `--danger-hover` | — | 同主按钮 disabled 逻辑 |

- **尺寸**：sm `高28 · text-sm · padding6×12` / md（默认）`高36 · text-base · 8×16` / lg `高44 · text-md · 10×20`。
- **loading**：左侧 spinner（16px）+ 文字保留，按钮禁用点击。
- **图标按钮**：正方形（28/36/44），必须 `aria-label`。

### 7.2 输入控件
| 组件 | 默认 | focus | error | disabled |
| --- | --- | --- | --- | --- |
| Input/Textarea/Select | 底 `--bg-surface` 边 `--border-default` 文字 `--text-primary` 占位 `--text-tertiary` | 边 `--border-focus` + 2px 焦点环 `--accent`@40% | 边 `--danger` + 下方红字 `text-sm` | 底 `#15171e` 文字 disabled |
| Date / Number | 同上 + 右侧图标 | 同上 | 同上 | 同上 |
| Switch | 关：底 `--border-strong`；开：底 `--accent` | 焦点环 | — | 降透明度 50% |
| Combobox / Tag-input | 同 Input + 下拉面板 `--bg-raised` `shadow-md` | 同上 | 同上 | — |

- **标签**：字段标签 `text-md/500`，必填后缀红色 `*`；错误信息 `text-sm` `--danger`。
- **校验时机**：失焦校验（格式类）+ 提交校验（必填/业务），见各 FR。

### 7.3 表格 Table
- 表头：粘性，底 `--bg-surface`，文字 `--text-secondary text-xs/600`，下边框 `--border-default`。
- 行：高 `48px`，分隔线 `--divider`，hover 底 `--bg-hover`，选中底 `--accent-subtle`。
- 可排序列：表头右侧排序图标（Lucide `chevron-up/down`）。
- 枚举列：渲染为 Tag（§7.7），颜色取 PRD §6.4。
- 密度：默认；紧凑模式行高 `36px`。

### 7.4 卡片 Card
- 底 `--bg-surface`，圆角 `rounded-lg`，内边距 `20`，`shadow-sm`，边框 `--border-default`。
- 标题 `text-md/600`，操作区右上角；hover 可选 `--border-strong`。

### 7.5 看板 列与卡片
- **列头**：状态名（取 §6.4 文案）+ 状态点（§6.4 hex）+ 计数徽标；列底 `--bg-base`。
- **任务卡**：底 `--bg-surface` `rounded-lg` 内边距 `12`；标题 `text-sm/500`、优先级 Tag、负责人头像、截止日（逾期红色 `--danger`）。
- **拖拽**：起浮 `shadow-md` + 轻微放大 `scale-1.02`；占位虚线框 `--border-strong`；拖拽手柄 `aria-label`。

### 7.6 模态 Modal / 抽屉 Drawer
- 模态：居中，宽 `480px`（lg `640`），底 `--bg-surface` `rounded-lg` `shadow-lg`，遮罩 `--bg-overlay`。
- 结构：标题栏（`text-lg/600` + 关闭图标）/ 内容 / 底部操作（右对齐，次按钮 + 主/危险按钮）。
- 危险确认：标题带警示图标，主操作用 danger 按钮，文案见 §12。
- 关闭：遮罩点击 / Esc / 关闭按钮；表单未保存时二次确认。

### 7.7 标签 Tag / 状态点
- Tag：圆角 `rounded-sm`，内边距 `2×8`，`text-xs/500`。语义色取 §6.4：底为 `色/12%`，文字/点为该色实色。
- 状态点：`8px` 圆点 + 文案，颜色取 §6.4。

### 7.8 头像 Avatar
- 尺寸：xs 20 / sm 28 / md 36；圆形；无图时显示姓名首字，底色按用户 id 哈希取调色板（`--accent`/`--accent-2`/`--info`/`--success`）。
- 头像组：重叠 `-8px`，超出显示 `+N`。

### 7.9 分页 Pagination
- 右下角；上一页/页码/下一页 + 「共 N 条 · 每页 20」；当前页底 `--accent-subtle` 文字 `--accent`。

### 7.10 树控件 Tree（部门树）
- 节点行高 `36`，缩进 `20px/层`，展开图标 `chevron-right`（展开旋转 90°）；选中底 `--accent-subtle`；可拖拽移动（起浮 `shadow-md`）。

### 7.11 Toast
- 右上角堆叠，底 `--bg-raised` `shadow-md` `rounded-md`，左侧语义色条（success/warning/danger/info）；自动消失 `3s`（错误类 `5s` 或手动关闭）。

---

## 8. 图标

- **图标库**：Lucide（`lucide-react`），描边风格，`stroke-width 1.5`。
- **尺寸**：默认 `16px`（`w-4 h-4`）；大号 `20px`（`w-5 h-5`）；紧凑表格 `14px`。
- **颜色**：跟随文字层级（`--text-secondary` 默认，hover `--text-primary`）。
- **可访问性**：纯图标按钮必须 `aria-label`。

---

## 9. 通用状态（9 态，每个交互组件必覆盖）

| 状态 | 表现 |
| --- | --- |
| 默认 | 上述各组件默认样式 |
| hover | 提升底色（`--bg-hover`）或边框（`--border-strong`），指针 `cursor-pointer` |
| active | 按压反馈（更深底色 / `scale-0.98`） |
| focus | 2px 焦点环 `--accent`@40%，键盘可见（`:focus-visible`） |
| disabled | 降透明/降色至 disabled 令牌，`cursor-not-allowed`，不可聚焦 |
| loading | spinner 占位 / 骨架屏（`--bg-raised` 微动画），操作禁用 |
| 空 | 居中插画占位 + 一句引导 + 可选主操作按钮（文案见 §12） |
| 错误 | 顶部/行内红色提示，标明原因 + 重试/下一步动作 |
| 无权限 | 隐藏写操作入口（按钮不渲染）；整页无权限显示 403 占位页 |

---

## 10. 动效

- **时长**：`fast 150ms`（hover/颜色）/ `base 200ms`（下拉/Tab/抽屉）/ `slow 300ms`（模态/页面过渡）。
- **缓动**：进入 `cubic-bezier(0.16,1,0.3,1)`（ease-out 强）；退出 `ease-in`。
- **拖拽**：跟手无延迟；释放回弹 `200ms`。
- **克制原则**：仅用于状态反馈与空间连续性，禁止装饰性循环动画；尊重 `prefers-reduced-motion`（关闭非必要动效）。

---

## 11. 可访问性

- 文字对比度 `≥ 4.5:1`（正文）、`≥ 3:1`（大字/图标）；强调色 `#6366f1` 在深底上达标。
- 所有交互元素键盘可达，`:focus-visible` 焦点环不可移除。
- 图标按钮、拖拽手柄、状态点配 `aria-label` / `aria-live`（Toast）。
- 表单错误用 `aria-describedby` 关联提示，不仅靠颜色传达。
- 模态打开锁焦点（focus trap），Esc 关闭。

---

## 12. 文案规范

- **按钮**：动词优先，简短——创建 / 保存 / 删除 / 取消 / 提交审核 / 通过 / 驳回 / 开始执行 / 重启任务 / 取消任务。
- **空状态**：`暂无{实体}，{引导动作}`。例：「暂无任务，点击右上角新建」「暂无待审，喝杯咖啡吧」。
- **错误提示**：`{原因} + {下一步}`。例：「邮箱或密码错误，请重试」「存在未完成子任务，请先完成后再提交」「当前状态不允许此操作，请刷新」。
- **危险确认**：说清后果 + 可逆性。例：「取消后任务不可恢复，确认取消？」「归档后项目下任务变为只读，可随时恢复，确认归档？」。
- **语气**：中文、专业、内部工具口吻；不卖萌、不用感叹号堆叠、不用 emoji 作状态传达（§4.7 R9）。
- **时间格式**：`YYYY-MM-DD HH:mm`（列表可用相对时间「3 分钟前」，hover 显示绝对时间）。

---

## 13. 与 PRD 的引用契约（防 drift）

| 内容 | 唯一来源 | 本规范如何用 |
| --- | --- | --- |
| 任务状态/优先级/项目状态等语义色 | PRD §6.4 枚举定义表 | Tag/状态点/看板列头直接引用，不重定义 |
| 字段属性（类型/校验/默认值） | PRD 各 FR「字段属性表」 | 表单组件按其渲染 |
| 9 态覆盖要求 | 本规范 §9 + PRD 各 FR DoD | 实现自检 |
| 组件全集 | 本规范 §7 | §4.7 R7 校验：不得自创组件类型 |
| 颜色全集 | 本规范 §2 + PRD §6.4 | §4.7 R8 校验：不得自行取色 |
