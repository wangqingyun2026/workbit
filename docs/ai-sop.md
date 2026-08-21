# AI 实现 SOP（Workbit 落地版）

> 从需求到可运行代码的全栈闭环工作流，覆盖**高保真 UI、可交互 HTML 原型、前后端代码**三场景。
> 配套通用骨架：[docs/templates/ai-sop-template.md](templates/ai-sop-template.md)（公司其他项目可复用）。
> 基准信源：PRD v4.5 [workbit-prd.md](specs/workbit-prd.md)。

---

## 1. 信源分层（单一信源，只引用不粘贴）

四层信源各司其职，跨信源**只引用、绝不复制定义**，避免 drift。

| 信源                        | 文件                                                     | 职责           |
| ------------------------- | ------------------------------------------------------ | ------------ |
| 业务规则 / 范围 / AC / 状态机      | [workbit-prd.md](specs/workbit-prd.md)                 | PRD v4.5（中枢） |
| API Request/Response body | [workbit-api-design.md](specs/workbit-api-design.md)   | 接口契约         |
| UI 设计令牌 / 组件              | [workbit-design-spec.md](specs/workbit-design-spec.md) | 前端视觉规格       |
| 数据模型 / 枚举                 | [prisma/schema.prisma](../prisma/schema.prisma)        | 数据库实体        |

铁律：**业务规则写 PRD；技术契约（API body / 设计令牌 / schema 字段）抽到对应信源；功能描述只引用、不重复粘贴**。

## 2. 信源查阅速查表

| 实现任务             | 首查                                                        | 次查                               | 验证                  |
| -------------------- | ----------------------------------------------------------- | ---------------------------------- | --------------------- |
| 实现某 FR 的页面     | PRD §7（该 FR：Story / Mental Model / UI-UX / 字段表 / AC） | design-spec §2~§7（令牌 + 组件）   | PRD §4.7 R7~R9        |
| 实现某 API 端点      | PRD §7（该 FR 接口段：METHOD + path + 权限码）              | api-design（对应章节 body schema） | PRD §4.7 R4~R6        |
| 选颜色 / 间距 / 字号 | design-spec §2~§5                                           | PRD §5.2（关键令牌速查）           | design-spec §13       |
| 选状态 / 优先级颜色  | **PRD §6.4 枚举表（唯一来源）**                             | —                                  | —                     |
| 确认功能范围边界     | PRD §1.3（In-Scope 17 个 P0）                               | PRD §10（路线图）                  | PRD §4.7 R1~R3        |
| 确认权限码           | PRD §4.1（RBAC 22 码 × 5 角色）                             | api-design（端点权限码列）         | PRD §11.3（越权矩阵） |
| 确认状态转换         | PRD §8.1 / §8.2（Mermaid + 迁移表）                         | api-design §4（状态机端点）        | PRD §11.3             |
| 数据权限范围         | PRD §4.2（org-scope 4 函数）                                | `src/lib/org-scope.ts`             | PRD §11.3             |

---

## 3. 三场景工作流

### 3.1 高保真 UI 实现

1. **定位 FR**：PRD §7 找目标 FR，通读 Story / Mental Model / UI-UX 描述 / 页面字段表 / 验收 AC。
2. **取视觉令牌**：design-spec §2 色彩 / §3 字体 / §4 间距栅格 / §5 圆角阴影。
3. **选组件**：design-spec §7（11 类）→ 先 `npx shadcn@latest search` 查现有 shadcn 组件，再 `add` 生成到 `src/components/ui/`，用 design-spec 令牌定制（不手写组件）。
4. **取语义色**：任务状态 / 优先级颜色**必须**取 PRD §6.4 枚举表（design-spec §7.7 明确引用，不重复定义）。
5. **覆盖九态**：design-spec §9（默认 / hover / active / focus / disabled / loading / 空 / 错误 / 无权限），每个交互组件必覆盖。
6. **自检**：design-spec §13 引用契约 + PRD §4.7 R7~R9（不增组件、不偏离令牌、不造状态色）。

### 3.2 可交互 HTML 原型

> 用途：评审确认交互与布局后**再落代码**，避免返工。产物是单文件 HTML，内嵌 CSS 变量。

1. **视觉来源**：design-spec 令牌为唯一来源（CSS 变量 `--bg-surface` / `--accent` 等直接内嵌）。
2. **参照模式**：`.superpowers/brainstorm/*.html`（架构图 / 状态机 / 数据模型原型，单文件可交互）。
3. **内容要求**：完整布局结构 + 关键交互（点击 / 切换 / 筛选）+ **真实文案（零占位符）** + 响应式断点（design-spec §6）。
4. **评审闭环**：原型经产品评审确认后，才进入 §3.3 代码实现。

### 3.3 前后端代码实现

**写接口（POST/PATCH/DELETE）流程**：

1. PRD §7 目标 FR 接口段 → `METHOD + path + 权限码` 骨架。
2. api-design 对应章节 → Request / Response body schema（字段类型 / 必填 / 副作用）。
3. `prisma/schema.prisma` → 实体字段 / 关系 / 枚举成员。
4. 实现 `src/app/api/v1/**/route.ts`：
   - 首行 `requirePermission(user.id, '<code>')` 门禁（返回非 null 即 `return denied`）；
   - 列表查询 `where` 叠加 `buildOrgScopeFilter` / `buildTaskScopeFilter`（§4.2，遗漏即越权）；
   - 状态流转经 task-machine 收口（不硬编码状态判断）；
   - 响应用 `src/lib/api-response.ts` helper（`success` / `paginated` / `badRequest` / ... ）。
5. 编码硬约定（PRD §4.6）：枚举用成员（`TaskStatus.in_review`）不用字面量；`useSearchParams` 包 `<Suspense>`；类型显式；列表必叠 org-scope。
6. 补 `prisma/seed.ts`：新增权限码写入 `PERMISSIONS` + `ROLE_PERMISSION_MAP`。
7. 门禁：husky pre-commit（`tsc --noEmit` + `eslint` + `.env` 入库防御）。

**UI 实现流程**：PRD §7 FR + design-spec → 复用 `src/lib`（auth-helpers / org-scope / api-response）→ 组件按 design-spec §7 规范 + Tailwind 令牌 → 类型从 Prisma client 推导。

---

## 4. 端到端流程（需求 → 交付）

```text
PRD / 原型评审（§3.2）
  → schema 迁移（改 prisma/schema.prisma 后 npm run db:migrate，生成迁移 + 应用）
  → seed（npm run db:seed，含新权限码）
  → API（route.ts + api-response helper + org-scope）
  → UI（组件 + design-spec 令牌）
  → AC 自测（PRD §7 各 FR 的 Gherkin Scenario）
  → 提交（husky: tsc + lint + .env 防御）
  → CI（GitHub Actions: typecheck + lint + build）
```

---

## 5. 防幻觉护栏（PRD §4.7 R1~R11 速记）

- **不自增**字段 / 枚举值 / 端点 / 组件 / 依赖（PRD 未定义的不造）。
- **只实现** PRD §1.3 In-Scope 的 17 个 P0 特性；非 In-Scope 的 FR 是前置规划，本期不实现。
- **新增写接口**必须同步补 `prisma/seed.ts` 的 `PERMISSIONS` / `ROLE_PERMISSION_MAP`。
- **枚举禁传字面量**：用 `TaskStatus.in_review`，不用 `'in_review'`。
- **列表查询必叠** org-scope filter（`buildOrgScopeFilter` / `buildTaskScopeFilter`）。

---

## 6. 常见反模式

| 反模式 | 后果 | 正解 |
| --- | --- | --- |
| 跨信源粘贴定义（如状态色写两处） | drift，改一处漏一处 | 状态色唯一在 PRD §6.4，design-spec 引用 |
| 硬编码状态 / 优先级颜色 | 与规范不一致 | 取 PRD §6.4 枚举表 |
| 列表查询漏 org-scope filter | 越权看数据 | 叠加 `buildOrgScopeFilter` / `buildTaskScopeFilter` |
| schema 字段改名不同步代码 | typecheck 挂 / 运行时断 | 改名后 grep 代码同步 `include` / `data` |
| 业务写接口靠 system_admin 短路 | 越权（system_admin 非超管） | system_admin 不短路；company_head 才超管 |
| 业务规则写进 api-design / design-spec | 信源混乱 | 业务规则只写 PRD，技术契约引用 |

---

## 7. 提交前自检清单

- [ ] `npm run typecheck` 过
- [ ] `npm run lint` 过
- [ ] PRD §7 该 FR 的 Gherkin AC 场景自测通过
- [ ] org-scope 越权用例（PRD §11.3）覆盖
- [ ] 新增权限码已补 `prisma/seed.ts`
- [ ] 枚举字段用成员不用字面量
- [ ] 跨信源无粘贴定义（状态色 / 业务规则只查不抄）
- [ ] UI 覆盖 design-spec §9 九态
