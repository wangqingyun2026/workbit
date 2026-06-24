# 任务编排系统 — PRD

> 版本: v3.0 | 日期: 2026-06-17 | 作者: [待填写]

**产品类型**: 内部工具（企业级任务管理平台）
**文档状态**: 草稿

---

## 背景与目标

### 背景

随着公司业务的多元化和团队规模的扩大，传统的任务管理方式（口头沟通、Excel 表格、即时通讯工具）已无法满足跨部门协作、多项目并行、任务追踪和绩效统计的需求。当前存在四个核心痛点：

**信息孤岛**：任务分配和进度信息分散在各个沟通渠道，项目经理无法实时掌握全局任务状态，管理层缺乏数据支撑决策。

**协作效率低**：任务指派依赖人工沟通，缺乏标准化的创建-审批-执行-验收流程，容易出现遗漏、延误和责任不清。

**统计困难**：员工的任务完成情况缺乏系统记录，绩效评估时缺少客观数据，项目复盘时无法追溯任务的时间线和执行过程。

**权限混乱**：不同管理层级对数据可见性和操作权限的需求不同，现有方式无法精细化控制"谁能看到什么、谁能操作什么"。

### 目标用户

| 用户角色 | 特征描述 | 核心诉求 | 使用场景 |
|---------|---------|---------|---------|
| 系统管理员 | IT 管理人员，负责公司信息化系统管理 | 统一管理组织架构和权限，降低管理成本 | 组织架构调整、人员入离职、权限配置 |
| 部门经理 | 部门总监或部门经理，管理一个部门下的多个项目 | 掌握部门项目全局进度，合理分配资源 | 项目审批、资源调配、部门绩效统计 |
| 项目经理/组长 | 具体项目的负责人或小组组长 | 高效拆解任务、跟踪进度、验收交付 | 项目规划、任务分配、进度监控、任务验收 |
| 普通员工 | 开发、设计、运营等一线执行人员 | 清晰了解自己的工作优先级，高效完成任务 | 查看任务、更新进度、提交完成、创建个人任务 |

> 一个用户可同时拥有多个角色。例如某人在 A 项目中担任项目经理，同时在 B 项目中作为普通员工参与。角色与组织架构的关联关系决定了数据权限的范围。

### 业务目标与成功指标

| 目标 | 衡量指标 | 目标值 | 监测方式 |
|------|---------|--------|---------|
| 统一任务管理入口 | 全公司项目和任务在平台上的覆盖率 | 上线3个月后达 95% | 系统统计 |
| 提升协作效率 | 任务从创建到完成的平均周期 | 较上线前缩短 20% | 系统统计 + 基线对比 |
| 提高任务按时完成率 | 按时完成任务占比 | >= 85% | 数据看板自动统计 |
| 实现数据驱动的绩效评估 | 绩效评估时使用系统数据的比例 | 上线6个月后达 80% | 问卷调研 + 系统统计 |

---

## 功能范围

- **包含**: 项目创建（多级审批）-> 任务分配（全员可建、一级审批）-> 执行跟踪 -> 验收归档 -> 统计分析全链路；四级组织架构权限管控；Web + 手机APP 双端
- **不包含**: 第三方项目管理工具集成（如 Jira）；工时审批流（仅记录，不审批）；文档协作编辑；即时通讯

---

## 功能规格

---

### 1. 账号与登录

---

### 1.1 密码登录

**原型**: `\prototype\task-orchestration` — 登录页 / 密码登录标签页

**接口**: `POST /v1/auth/login/password` → `PasswordLoginReqVO -> ResultInfo<LoginRespVO>`

**前置条件**:
- 用户账号已创建（由系统管理员或部门负责人在后台创建，不支持自助注册）
- 用户账号处于启用状态（未停用、未锁定）
- 无前置登录态要求（公开接口）

**输入** (PasswordLoginReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| phone | String | 是 | 手机号，11位数字，作为登录凭证 |
| password | String | 是 | 密码，包含大小写字母和数字，最少8位 |
| deviceType | String | 是 | 设备类型，枚举: WEB / APP |

**输出** (LoginRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| accessToken | String | 是 | JWT 访问令牌 |
| tokenType | String | 是 | 令牌类型，固定值 "Bearer" |
| expiresIn | Long | 是 | 令牌有效时长（秒）。WEB端: 604800 (7天)；APP端: 2592000 (30天) |
| userId | Long | 是 | 用户ID |
| userName | String | 是 | 用户姓名 |
| phone | String | 是 | 手机号（中间4位脱敏，如 138****1234） |
| email | String | 否 | 邮箱地址 |
| role | String | 是 | 组织架构角色，枚举: ADMIN / DEPT_MANAGER / PROJECT_MANAGER / MEMBER |
| avatar | String | 否 | 头像 URL |
| departmentId | Long | 是 | 所属部门ID |
| departmentName | String | 是 | 所属部门名称 |
| teamId | Long | 是 | 所属小组ID |
| teamName | String | 是 | 所属小组名称 |
| firstLogin | Boolean | 是 | 是否首次登录（true 时前端强制跳转修改密码页） |

**行为**:
1. 校验手机号格式（11位数字），不合法返回参数错误。
2. 根据手机号查询用户记录；未找到则返回"手机号或密码错误"（不暴露"手机号未注册"的具体信息，防止枚举攻击）。
3. 检查用户状态：若账号已停用，返回"账号已停用，请联系管理员"。
4. 检查账号是否处于锁定状态（lockUntil > 当前时间）：若锁定中，返回"账号已锁定，请{剩余分钟}分钟后再试"。
5. 使用 bcrypt 校验密码：
   - 密码正确：清除失败计数，进入步骤 6。
   - 密码错误：失败计数 +1。若累计达 5 次，设置锁定时间为当前时间 + 30分钟，返回"密码错误次数过多，账号已锁定，请30分钟后再试"。否则返回"手机号或密码错误"（不区分手机号不存在和密码错误）。
6. 若 firstLogin = true，仍然颁发 Token 但在响应中设置 firstLogin 标记，前端据此强制跳转修改密码页。
7. 生成 JWT Token，有效期根据 deviceType 设置（WEB: 7天, APP: 30天），支持自动续期。
8. 记录登录日志（用户ID、登录方式:PASSWORD、设备类型、IP、时间）。
9. 返回 LoginRespVO。

**后置条件**: 写入登录日志记录；若密码错误则更新失败计数；若密码正确则重置失败计数并生成 Token 会话。

**异常与边界**:
- [手机号未注册] -> 返回统一错误信息"手机号或密码错误"（与密码错误提示一致，防止手机号枚举）
- [密码错误累计达 5 次] -> 锁定账号 30 分钟，返回"密码错误次数过多，账号已锁定，请30分钟后再试"
- [账号已锁定（lockUntil 未到期）] -> 返回"账号已锁定，请{N}分钟后再试"
- [账号已停用] -> 返回"账号已停用，请联系管理员"
- [首次登录（firstLogin=true）] -> 正常颁发 Token，响应中 firstLogin=true，前端强制引导修改密码
- [同一账号多端同时登录] -> 允许，不限制多端同时在线

**幂等性**: 是（相同凭证重复调用结果一致，不产生副作用；仅更新登录日志）

**示例**:
```json
// Request
{
  "phone": "13812345678",
  "password": "MyPass123",
  "deviceType": "WEB"
}

// Response (success)
{
  "code": 200,
  "message": "success",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "tokenType": "Bearer",
    "expiresIn": 604800,
    "userId": 1001,
    "userName": "张三",
    "phone": "138****5678",
    "email": "zhangsan@company.com",
    "role": "PROJECT_MANAGER",
    "avatar": "https://cdn.company.com/avatars/1001.png",
    "departmentId": 10,
    "departmentName": "技术研发部",
    "teamId": 20,
    "teamName": "后端组",
    "firstLogin": false
  }
}

// Response (password wrong, 3rd time)
{
  "code": 401,
  "message": "手机号或密码错误",
  "data": null
}

// Response (account locked after 5th wrong attempt)
{
  "code": 423,
  "message": "密码错误次数过多，账号已锁定，请30分钟后再试",
  "data": null
}
```

---

### 1.2 验证码登录

**原型**: `\prototype\task-orchestration` — 登录页 / 验证码登录标签页

**接口**: `POST /v1/auth/login/sms-code` → `SmsCodeLoginReqVO -> ResultInfo<LoginRespVO>`

**前置条件**:
- 用户已通过 1.3 发送短信验证码接口向目标手机号发送了有效验证码
- 用户账号已创建且处于启用状态
- 无前置登录态要求（公开接口）

**输入** (SmsCodeLoginReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| phone | String | 是 | 手机号，11位数字 |
| smsCode | String | 是 | 短信验证码，6位数字 |
| deviceType | String | 是 | 设备类型，枚举: WEB / APP |

**输出** (LoginRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| accessToken | String | 是 | JWT 访问令牌 |
| tokenType | String | 是 | 令牌类型，固定值 "Bearer" |
| expiresIn | Long | 是 | 令牌有效时长（秒）。WEB端: 604800；APP端: 2592000 |
| userId | Long | 是 | 用户ID |
| userName | String | 是 | 用户姓名 |
| phone | String | 是 | 手机号（中间4位脱敏） |
| email | String | 否 | 邮箱地址 |
| role | String | 是 | 组织架构角色，枚举: ADMIN / DEPT_MANAGER / PROJECT_MANAGER / MEMBER |
| avatar | String | 否 | 头像 URL |
| departmentId | Long | 是 | 所属部门ID |
| departmentName | String | 是 | 所属部门名称 |
| teamId | Long | 是 | 所属小组ID |
| teamName | String | 是 | 所属小组名称 |
| firstLogin | Boolean | 是 | 是否首次登录 |

**行为**:
1. 校验手机号格式（11位数字），不合法返回参数错误。
2. 根据手机号查询用户记录；未找到则返回"该手机号未注册，请联系管理员"。
3. 检查用户状态：若账号已停用，返回"账号已停用，请联系管理员"。
4. 根据手机号查询有效的短信验证码记录（未使用、未过期）：
   - 无有效记录：返回"请先获取验证码"。
   - 验证码已过期（当前时间 > sendTime + 5分钟）：返回"验证码已过期，请重新获取"。
   - 验证码不匹配：返回"验证码错误，请重新输入"。
5. 验证码匹配成功，标记该验证码记录为已使用。
6. 检查 firstLogin 标记。
7. 生成 JWT Token，有效期根据 deviceType 设置（WEB: 7天, APP: 30天），支持自动续期。
8. 记录登录日志（用户ID、登录方式:SMS_CODE、设备类型、IP、时间）。
9. 返回 LoginRespVO。

**后置条件**: 短信验证码标记为已使用；写入登录日志记录；生成 Token 会话。

**异常与边界**:
- [手机号未注册] -> 返回"该手机号未注册，请联系管理员"
- [验证码过期（超过5分钟）] -> 返回"验证码已过期，请重新获取"
- [验证码错误] -> 返回"验证码错误，请重新输入"
- [未发送过验证码] -> 返回"请先获取验证码"
- [账号已停用] -> 返回"账号已停用，请联系管理员"
- [验证码登录不涉及密码错误锁定机制] -> 验证码登录失败不计入密码错误次数

**幂等性**: 否（每次成功调用消耗一条验证码记录，产生新的 Token 会话）

**示例**:
```json
// Request
{
  "phone": "13812345678",
  "smsCode": "385721",
  "deviceType": "APP"
}

// Response (success)
{
  "code": 200,
  "message": "success",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "tokenType": "Bearer",
    "expiresIn": 2592000,
    "userId": 1001,
    "userName": "张三",
    "phone": "138****5678",
    "email": "zhangsan@company.com",
    "role": "PROJECT_MANAGER",
    "avatar": "https://cdn.company.com/avatars/1001.png",
    "departmentId": 10,
    "departmentName": "技术研发部",
    "teamId": 20,
    "teamName": "后端组",
    "firstLogin": false
  }
}

// Response (code expired)
{
  "code": 400,
  "message": "验证码已过期，请重新获取",
  "data": null
}
```

---

### 1.3 发送短信验证码

**原型**: `\prototype\task-orchestration` — 登录页 / "获取验证码"按钮；忘记密码页 / "获取验证码"按钮

**接口**: `POST /v1/auth/sms/send-code` → `SendSmsCodeReqVO -> ResultInfo<SendSmsCodeRespVO>`

**前置条件**:
- 无前置登录态要求（公开接口）
- 目标手机号在60秒内未发送过验证码（频率限制）

**输入** (SendSmsCodeReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| phone | String | 是 | 手机号，11位数字 |
| scene | String | 是 | 使用场景，枚举: LOGIN / RESET_PASSWORD。LOGIN 用于验证码登录，RESET_PASSWORD 用于忘记密码重置 |

**输出** (SendSmsCodeRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| expiresIn | Integer | 是 | 验证码有效时长（秒），固定值 300（5分钟） |

**行为**:
1. 校验手机号格式（11位数字），不合法返回参数错误。
2. 检查频率限制：查询该手机号最近一次发送时间，若距今不足 60 秒，返回"发送过于频繁，请{剩余秒数}秒后再试"。
3. 根据 scene 做前置校验：
   - scene=LOGIN：不校验手机号是否已注册（允许在验证码登录时提示未注册）。
   - scene=RESET_PASSWORD：校验手机号是否已注册，未注册则返回"该手机号未注册，请联系管理员"。
4. 生成6位随机数字验证码。
5. 调用短信服务商 API 发送验证码短信。
6. 发送成功：将验证码记录存入数据库（手机号、验证码密文、场景、发送时间、过期时间、使用状态:未使用）。
7. 发送失败：自动重试1次。重试仍失败则返回"验证码发送失败，请稍后重试"。
8. 返回 SendSmsCodeRespVO。

**后置条件**: 写入短信验证码记录（手机号、验证码密文、场景、sendTime、expireTime、used=false）。

**异常与边界**:
- [60秒内重复发送] -> 返回"发送过于频繁，请{N}秒后再试"
- [短信发送失败（服务商异常）] -> 自动重试1次，仍失败则返回"验证码发送失败，请稍后重试"
- [scene=RESET_PASSWORD 且手机号未注册] -> 返回"该手机号未注册，请联系管理员"
- [手机号格式非法] -> 返回参数错误

**幂等性**: 否（每次成功调用生成新的验证码记录并发送短信）

---

### 1.4 忘记密码/重置密码

**原型**: `\prototype\task-orchestration` — 登录页 / "忘记密码"链接 -> 重置密码页

**接口**: `POST /v1/auth/password/reset` → `ResetPasswordReqVO -> ResultInfo<Boolean>`

**前置条件**:
- 用户已通过 1.3 发送短信验证码接口（scene=RESET_PASSWORD）向目标手机号发送了有效验证码
- 目标手机号对应的账号存在且未被停用
- 无前置登录态要求（公开接口）

**输入** (ResetPasswordReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| phone | String | 是 | 手机号，11位数字 |
| smsCode | String | 是 | 短信验证码，6位数字（scene=RESET_PASSWORD） |
| newPassword | String | 是 | 新密码，要求：包含大小写字母和数字，最少8位 |

**输出** (Boolean)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| data | Boolean | 是 | 操作结果，true 表示重置成功 |

**行为**:
1. 校验手机号格式和新密码强度规则（包含大小写字母和数字，最少8位），不合法返回参数错误。
2. 根据手机号查询用户记录；未找到则返回"该手机号未注册，请联系管理员"。
3. 检查用户状态：若账号已停用，返回"账号已停用，请联系管理员"。
4. 校验短信验证码（scene=RESET_PASSWORD）：
   - 无有效记录：返回"请先获取验证码"。
   - 验证码已过期：返回"验证码已过期，请重新获取"。
   - 验证码不匹配：返回"验证码错误，请重新输入"。
5. 验证码匹配成功，标记该验证码记录为已使用。
6. 使用 bcrypt 对新密码进行加密，更新用户表中的 password 字段。
7. 将 firstLogin 标记重置为 false（用户已主动设置过密码，后续登录不再强制修改）。
8. 清除该用户的所有活跃 Token 会话（强制重新登录）。
9. 记录操作日志（用户ID、操作类型:RESET_PASSWORD、时间、IP）。
10. 返回成功。

**后置条件**: 用户密码更新为 bcrypt 加密后的新密码；firstLogin 标记重置为 false；该用户所有活跃 Token 失效；写入操作日志。

**异常与边界**:
- [手机号未注册] -> 返回"该手机号未注册，请联系管理员"
- [验证码过期] -> 返回"验证码已过期，请重新获取"
- [验证码错误] -> 返回"验证码错误，请重新输入"
- [新密码不符合强度要求] -> 返回"密码必须包含大小写字母和数字，且不少于8位"
- [新密码与当前密码相同] -> 返回"新密码不能与当前密码相同"
- [账号已停用] -> 返回"账号已停用，请联系管理员"

**幂等性**: 否（每次成功调用更新密码并使 Token 失效；验证码一次性使用）

---

### 2. 个人设置

---

### 2.1 获取个人信息

**原型**: `\prototype\task-orchestration` — 个人设置页 / 基本信息区域

**接口**: `GET /v1/user/profile` → `ResultInfo<UserProfileRespVO>`

**前置条件**:
- 用户已登录，携带有效 Token

**输入**: 无（从 Token 中提取 userId）

**输出** (UserProfileRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| userId | Long | 是 | 用户ID |
| userName | String | 是 | 用户姓名 |
| nickname | String | 否 | 昵称/显示名称 |
| phone | String | 是 | 手机号（完整，不脱敏） |
| email | String | 否 | 邮箱地址 |
| avatar | String | 否 | 头像 URL |
| role | String | 是 | 组织架构角色，枚举: ADMIN / DEPT_MANAGER / PROJECT_MANAGER / MEMBER |
| departmentId | Long | 是 | 所属部门ID |
| departmentName | String | 是 | 所属部门名称 |
| teamId | Long | 是 | 所属小组ID |
| teamName | String | 是 | 所属小组名称 |
| createdAt | String | 是 | 账号创建时间，ISO 8601 格式 |
| lastLoginAt | String | 否 | 最近登录时间，ISO 8601 格式 |

**行为**:
1. 从 Token 中提取 userId。
2. 根据 userId 查询用户表，关联查询部门名称和小组名称。
3. 返回 UserProfileRespVO。

**后置条件**: 无副作用，只读查询。

**异常与边界**:
- [用户不存在（Token 对应的用户已被删除）] -> 返回 401"用户不存在或已被删除"
- [Token 无效或过期] -> 返回 401"登录已过期，请重新登录"

**幂等性**: 是（只读查询，重复调用结果一致）

---

### 2.2 更新个人信息

**原型**: `\prototype\task-orchestration` — 个人设置页 / 基本信息编辑

**接口**: `PUT /v1/user/profile` → `UpdateProfileReqVO -> ResultInfo<UserProfileRespVO>`

**前置条件**:
- 用户已登录，携带有效 Token

**输入** (UpdateProfileReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| nickname | String | 否 | 昵称/显示名称，最长 30 字符 |
| email | String | 否 | 邮箱地址，需符合邮箱格式 |
| avatar | String | 否 | 头像 URL（由前端上传文件后获得） |

**输出** (UserProfileRespVO): 同 2.1 获取个人信息的输出结构。

**行为**:
1. 从 Token 中提取 userId。
2. 校验输入字段格式（邮箱格式、字符长度限制）。
3. 更新用户表中对应的字段（仅更新传入的非 null 字段）。
4. 查询更新后的完整用户信息，关联部门名称和小组名称。
5. 返回 UserProfileRespVO。

**后置条件**: 用户表中对应字段被更新。

**异常与边界**:
- [邮箱格式不合法] -> 返回"邮箱格式不正确"
- [昵称超过 30 字符] -> 返回"昵称最长30个字符"
- [用户不存在] -> 返回 401"用户不存在或已被删除"

**幂等性**: 是（相同参数重复调用，结果一致，不产生额外副作用）

---

### 2.3 更新通知偏好

**原型**: `\prototype\task-orchestration` — 个人设置页 / 通知偏好设置

**接口**: `PUT /v1/user/notification-preferences` → `NotificationPreferenceReqVO -> ResultInfo<NotificationPreferenceRespVO>`

**前置条件**:
- 用户已登录，携带有效 Token

**输入** (NotificationPreferenceReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| inAppEnabled | Boolean | 否 | 站内通知全局开关，默认 true（开启） |
| emailEnabled | Boolean | 否 | 邮件通知全局开关，默认 true（开启） |
| eventPreferences | List | 否 | 按事件类型的单独开关列表，见下表 |
| quietHoursEnabled | Boolean | 否 | 免打扰时段开关，默认 false |
| quietHoursStart | String | 否 | 免打扰开始时间，格式 HH:mm，如 "22:00" |
| quietHoursEnd | String | 否 | 免打扰结束时间，格式 HH:mm，如 "08:00" |

eventPreferences 子对象:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| eventType | String | 是 | 事件类型枚举值（参见枚举映射-通知类型） |
| inAppEnabled | Boolean | 是 | 该事件的站内通知开关 |
| emailEnabled | Boolean | 是 | 该事件的邮件通知开关 |

**输出** (NotificationPreferenceRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| inAppEnabled | Boolean | 是 | 站内通知全局开关 |
| emailEnabled | Boolean | 是 | 邮件通知全局开关 |
| eventPreferences | List | 是 | 按事件类型的开关列表 |
| quietHoursEnabled | Boolean | 是 | 免打扰时段开关 |
| quietHoursStart | String | 否 | 免打扰开始时间 |
| quietHoursEnd | String | 否 | 免打扰结束时间 |

**行为**:
1. 从 Token 中提取 userId。
2. 校验输入：若 quietHoursEnabled=true，则 quietHoursStart 和 quietHoursEnd 必填且格式合法。
3. 更新或插入用户通知偏好记录（全量覆盖方式，以传入的完整配置为准）。
4. 返回更新后的完整通知偏好配置。

**后置条件**: 用户通知偏好配置表被更新；后续通知发送时按新配置执行。

**异常与边界**:
- [免打扰时间格式不合法] -> 返回"免打扰时间格式不正确，请使用 HH:mm 格式"
- [免打扰开启但未填写起止时间] -> 返回"请设置免打扰时段的起止时间"
- [eventPreferences 中包含无效的事件类型] -> 返回"包含不支持的事件类型: {eventType}"

**幂等性**: 是（全量覆盖方式，相同参数重复调用结果一致）

---

### 3. 组织管理

---

### 3.1 创建部门

**原型**: `\prototype\task-orchestration` — 组织管理页 / 部门管理 / "创建部门"按钮

**接口**: `POST /v1/org/departments` → `CreateDepartmentReqVO -> ResultInfo<DepartmentRespVO>`

**前置条件**:
- 用户已登录，角色为 ADMIN（系统管理员）
- 指定的部门负责人 userId 存在且为启用状态

**输入** (CreateDepartmentReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| departmentName | String | 是 | 部门名称，全局唯一，最长 50 字符 |
| departmentCode | String | 否 | 部门编码，系统自动生成（规则: DEPT + 6位序列号），支持手动修改，全局唯一 |
| managerId | Long | 是 | 部门负责人用户ID |
| description | String | 否 | 部门描述，最长 200 字符 |

**输出** (DepartmentRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| departmentId | Long | 是 | 部门ID |
| departmentName | String | 是 | 部门名称 |
| departmentCode | String | 是 | 部门编码 |
| managerId | Long | 是 | 部门负责人用户ID |
| managerName | String | 是 | 部门负责人姓名 |
| description | String | 否 | 部门描述 |
| status | String | 是 | 状态: ACTIVE / DISABLED |
| memberCount | Integer | 是 | 部门下成员总数 |
| teamCount | Integer | 是 | 部门下小组总数 |
| createdAt | String | 是 | 创建时间，ISO 8601 格式 |
| updatedAt | String | 是 | 更新时间，ISO 8601 格式 |

**行为**:
1. 校验必填字段。
2. 校验部门名称唯一性（全库比对，不区分前后空格）。
3. 若 departmentCode 为空，系统自动生成部门编码。
4. 若 departmentCode 非空，校验编码唯一性。
5. 校验 managerId 对应的用户存在且状态为启用。
6. 插入部门记录，状态为 ACTIVE。
7. 记录操作日志（操作类型:CREATE_DEPARTMENT、操作人、部门名称、时间）。
8. 返回 DepartmentRespVO。

**后置条件**: 写入部门表记录；写入操作日志。

**异常与边界**:
- [部门名称重复] -> 返回"部门名称已存在，请修改后重试"
- [部门编码重复] -> 返回"部门编码已存在，请修改后重试"
- [部门负责人不存在] -> 返回"指定的部门负责人不存在"
- [部门负责人已停用] -> 返回"指定的部门负责人已停用，请选择其他人员"
- [操作人无 ADMIN 权限] -> 返回 403"无操作权限"

**幂等性**: 否（每次成功调用创建新的部门记录）

---

### 3.2 查询部门列表

**原型**: `\prototype\task-orchestration` — 组织管理页 / 部门列表

**接口**: `POST /v1/org/departments/search` → `SearchDepartmentReqVO -> ResultInfo<PageResult<DepartmentRespVO>>`

**前置条件**:
- 用户已登录

**输入** (SearchDepartmentReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| keyword | String | 否 | 搜索关键词，匹配部门名称或部门编码 |
| status | String | 否 | 状态筛选，枚举: ACTIVE / DISABLED，不填则查全部 |
| pageNum | Integer | 否 | 页码，默认 1 |
| pageSize | Integer | 否 | 每页条数，默认 20，最大 100 |

**输出** (PageResult\<DepartmentRespVO\>)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| list | List\<DepartmentRespVO\> | 是 | 部门列表，结构同 3.1 输出 |
| pageNum | Integer | 是 | 当前页码 |
| pageSize | Integer | 是 | 每页条数 |
| total | Long | 是 | 符合条件的总记录数 |

**行为**:
1. 根据 keyword 模糊匹配部门名称或编码。
2. 根据 status 精确筛选。
3. 按创建时间倒序排列。
4. 分页返回。

**后置条件**: 无副作用，只读查询。

**异常与边界**:
- [无匹配数据] -> 返回空列表，total=0
- [pageSize 超过 100] -> 自动截断为 100

**幂等性**: 是（只读查询）

---

### 3.3 停用/删除部门

**原型**: `\prototype\task-orchestration` — 组织管理页 / 部门管理 / "停用"或"删除"操作

**接口（停用）**: `POST /v1/org/departments/{departmentId}/disable` → `ResultInfo<Boolean>`

**接口（删除）**: `DELETE /v1/org/departments/{departmentId}` → `ResultInfo<Boolean>`

**前置条件**:
- 用户已登录，角色为 ADMIN（系统管理员）
- 目标部门存在

**输入**:
- departmentId (Long, path parameter): 部门ID

**输出** (Boolean)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| data | Boolean | 是 | 操作结果，true 表示成功 |

**行为（停用）**:
1. 校验部门存在且当前状态为 ACTIVE。
2. 检查部门下是否有进行中的项目（状态为 IN_PROGRESS 或 PLANNING）：若有则阻止停用。
3. 将部门状态更新为 DISABLED。
4. 将该部门下所有小组状态更新为 DISABLED。
5. 将该部门下所有成员的部门关联置为"未分配"（departmentId=null），小组关联置为"未分配"（teamId=null）。
6. 被置为"未分配"的成员不可创建新任务，直到重新分配到有效部门/小组。
7. 记录操作日志。
8. 返回成功。

**行为（删除）**:
1. 校验部门存在。
2. 检查部门下是否有下属小组：若有则阻止删除。
3. 检查部门下是否有成员：若有则阻止删除。
4. 检查部门是否有关联项目（任何状态）：若有则阻止删除。
5. 物理删除部门记录（删除后不可恢复）。
6. 记录操作日志。
7. 返回成功。

**后置条件（停用）**: 部门及其下属小组状态变为 DISABLED；下属成员的部门/小组关联清除；写入操作日志。

**后置条件（删除）**: 部门记录被物理删除；写入操作日志。

**异常与边界**:
- [停用：部门下存在进行中的项目] -> 返回"该部门下有进行中的项目，请先处理或迁移项目"
- [停用：部门已处于停用状态] -> 返回"该部门已处于停用状态"
- [删除：部门下有小组] -> 返回"该部门下有小组，无法删除"
- [删除：部门下有成员] -> 返回"该部门下有成员，无法删除"
- [删除：部门有关联项目] -> 返回"该部门有关联项目，无法删除"
- [部门不存在] -> 返回"部门不存在"
- [操作人无 ADMIN 权限] -> 返回 403"无操作权限"

**幂等性**: 停用-是（重复调用结果一致）；删除-否（物理删除后记录不存在，再次调用返回"部门不存在"）

---

### 3.4 创建小组

**原型**: `\prototype\task-orchestration` — 组织管理页 / 小组管理 / "创建小组"按钮

**接口**: `POST /v1/org/teams` → `CreateTeamReqVO -> ResultInfo<TeamRespVO>`

**前置条件**:
- 用户已登录，角色为 ADMIN（系统管理员）或 DEPT_MANAGER（该部门的部门经理）
- 目标部门存在且状态为 ACTIVE
- 指定的小组组长 userId 存在且为启用状态

**输入** (CreateTeamReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| teamName | String | 是 | 小组名称，部门内唯一，最长 50 字符 |
| departmentId | Long | 是 | 所属部门ID |
| leaderId | Long | 是 | 小组组长用户ID |
| description | String | 否 | 小组描述，最长 200 字符 |

**输出** (TeamRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| teamId | Long | 是 | 小组ID |
| teamName | String | 是 | 小组名称 |
| teamCode | String | 是 | 小组编码，系统自动生成 |
| departmentId | Long | 是 | 所属部门ID |
| departmentName | String | 是 | 所属部门名称 |
| leaderId | Long | 是 | 小组组长用户ID |
| leaderName | String | 是 | 小组组长姓名 |
| description | String | 否 | 小组描述 |
| status | String | 是 | 状态: ACTIVE / DISABLED |
| memberCount | Integer | 是 | 小组成员总数 |
| createdAt | String | 是 | 创建时间，ISO 8601 格式 |
| updatedAt | String | 是 | 更新时间，ISO 8601 格式 |

**行为**:
1. 校验必填字段。
2. 校验目标部门存在且状态为 ACTIVE。
3. 校验小组名称在目标部门内的唯一性。
4. 校验 leaderId 对应的用户存在且状态为启用。
5. 校验操作人权限：ADMIN 可操作任意部门，DEPT_MANAGER 仅可操作本部门。
6. 系统自动生成小组编码。
7. 插入小组记录，状态为 ACTIVE。
8. 记录操作日志。
9. 返回 TeamRespVO。

**后置条件**: 写入小组表记录；写入操作日志。

**异常与边界**:
- [部门不存在] -> 返回"所属部门不存在"
- [部门已停用] -> 返回"所属部门已停用，无法创建小组"
- [小组名称在部门内重复] -> 返回"该部门下已存在同名小组，请修改"
- [小组组长不存在] -> 返回"指定的小组组长不存在"
- [小组组长已停用] -> 返回"指定的小组组长已停用，请选择其他人员"
- [DEPT_MANAGER 操作非本部门] -> 返回 403"无操作权限，仅可管理本部门"

**幂等性**: 否（每次成功调用创建新的小组记录）

---

### 3.5 查询小组列表

**原型**: `\prototype\task-orchestration` — 组织管理页 / 小组列表

**接口**: `POST /v1/org/teams/search` → `SearchTeamReqVO -> ResultInfo<PageResult<TeamRespVO>>`

**前置条件**:
- 用户已登录

**输入** (SearchTeamReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| departmentId | Long | 否 | 按部门ID筛选 |
| keyword | String | 否 | 搜索关键词，匹配小组名称 |
| status | String | 否 | 状态筛选，枚举: ACTIVE / DISABLED |
| pageNum | Integer | 否 | 页码，默认 1 |
| pageSize | Integer | 否 | 每页条数，默认 20，最大 100 |

**输出** (PageResult\<TeamRespVO\>): 结构同 3.2 分页格式，list 内为 TeamRespVO。

**行为**:
1. 根据 departmentId 精确筛选。
2. 根据 keyword 模糊匹配小组名称。
3. 根据 status 精确筛选。
4. 按创建时间倒序排列。
5. 分页返回。

**后置条件**: 无副作用，只读查询。

**异常与边界**:
- [无匹配数据] -> 返回空列表，total=0
- [departmentId 对应的部门不存在] -> 返回空列表（不报错）

**幂等性**: 是（只读查询）

---

### 3.6 添加成员

**原型**: `\prototype\task-orchestration` — 组织管理页 / 成员管理 / "添加成员"按钮

**接口**: `POST /v1/org/members` → `AddMemberReqVO -> ResultInfo<MemberRespVO>`

**前置条件**:
- 用户已登录，角色为 ADMIN（系统管理员）或 DEPT_MANAGER（部门负责人）
- 目标部门和小组存在且状态为 ACTIVE

**输入** (AddMemberReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| userName | String | 是 | 姓名，最长 30 字符 |
| phone | String | 是 | 手机号，11位数字，全局唯一，作为登录凭证 |
| email | String | 否 | 邮箱地址，用于邮件通知 |
| departmentId | Long | 是 | 所属部门ID |
| teamId | Long | 是 | 所属小组ID |
| role | String | 是 | 岗位角色，枚举: DEPT_MANAGER / PROJECT_MANAGER / MEMBER |

**输出** (MemberRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| userId | Long | 是 | 用户ID |
| userName | String | 是 | 姓名 |
| phone | String | 是 | 手机号（中间4位脱敏） |
| email | String | 否 | 邮箱地址 |
| departmentId | Long | 是 | 所属部门ID |
| departmentName | String | 是 | 所属部门名称 |
| teamId | Long | 是 | 所属小组ID |
| teamName | String | 是 | 所属小组名称 |
| role | String | 是 | 岗位角色 |
| status | String | 是 | 状态: ACTIVE / DISABLED |
| createdAt | String | 是 | 创建时间，ISO 8601 格式 |

**行为**:
1. 校验必填字段和格式。
2. 校验手机号全局唯一性（包含已停用的账号，防止手机号重复）。
3. 校验部门存在且状态为 ACTIVE。
4. 校验小组存在、状态为 ACTIVE、且属于目标部门。
5. 创建用户账号：
   - 密码：系统生成随机初始密码（符合强度要求：大小写字母+数字，8位）。
   - 状态：ACTIVE。
   - firstLogin：true（首次登录强制修改密码）。
6. 通过短信将初始密码发送至员工手机。
7. 短信发送失败：账号仍创建成功，但在响应中附带警告信息"账号创建成功，但初始密码短信发送失败，请手动通知该员工"。
8. 记录操作日志。
9. 返回 MemberRespVO。

**后置条件**: 写入用户表记录（含 bcrypt 加密的初始密码）；发送初始密码短信；写入操作日志。

**异常与边界**:
- [手机号已存在（全局唯一）] -> 返回"该手机号已被注册"
- [部门不存在或已停用] -> 返回"所属部门不存在或已停用"
- [小组不存在或已停用] -> 返回"所属小组不存在或已停用"
- [小组不属于目标部门] -> 返回"所选小组不属于目标部门"
- [操作人无权限] -> ADMIN 可操作任意部门，DEPT_MANAGER 仅可操作本部门，其他角色返回 403
- [短信发送失败] -> 账号创建成功，返回警告"初始密码短信发送失败，请手动通知该员工"

**幂等性**: 否（每次成功调用创建新的用户账号）

---

### 3.7 批量导入成员

**原型**: `\prototype\task-orchestration` — 组织管理页 / 成员管理 / "批量导入"按钮

**接口**: `POST /v1/org/members/import` → `Multipart(file) -> ResultInfo<ImportMemberRespVO>`

**前置条件**:
- 用户已登录，角色为 ADMIN 或 DEPT_MANAGER
- Excel 文件符合模板格式

**输入** (Multipart file)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| file | File | 是 | Excel 文件（.xlsx），单文件，最大 5MB |

Excel 文件列定义:

| 列名 | 必填 | 说明 |
|------|------|------|
| 姓名 | 是 | 最长 30 字符 |
| 手机号 | 是 | 11位数字，全局唯一 |
| 邮箱 | 否 | 邮箱格式 |
| 所属部门编码 | 是 | 系统中已存在的部门编码 |
| 所属小组编码 | 是 | 系统中已存在的小组编码 |
| 岗位角色 | 是 | 部门经理/项目经理/普通员工 |

**输出** (ImportMemberRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| totalCount | Integer | 是 | Excel 中有效数据行总数 |
| successCount | Integer | 是 | 成功导入数 |
| failCount | Integer | 是 | 失败数 |
| failDetails | List | 否 | 失败明细 |

failDetails 子对象:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| rowNum | Integer | 是 | Excel 行号 |
| name | String | 是 | 姓名 |
| reason | String | 是 | 失败原因 |

**行为**:
1. 解析 Excel 文件，校验文件格式和大小。
2. 提供模板下载接口（GET /v1/org/members/import/template），不在本功能范围内。
3. 逐行校验：必填字段、手机号格式、部门编码存在性、小组编码存在性及归属关系、角色枚举合法性。
4. 校验手机号全局唯一性（与库中已有数据比对 + 文件内去重）。
5. 校验通过的行：批量创建用户账号（逻辑同 3.6 添加成员），生成初始密码并通过短信发送。
6. 校验不通过的行：记录失败原因，跳过不创建。
7. 所有行处理完毕后，返回汇总结果。
8. 记录操作日志（导入总数、成功数、失败数）。

**后置条件**: 批量写入用户表记录；批量发送初始密码短信；写入操作日志。

**异常与边界**:
- [文件格式非 .xlsx] -> 返回"仅支持 .xlsx 格式文件"
- [文件超过 5MB] -> 返回"文件大小不能超过 5MB"
- [Excel 无有效数据行] -> 返回"文件中没有有效数据"
- [部分行校验失败] -> 成功行正常导入，失败行在 failDetails 中列出
- [全部行校验失败] -> successCount=0，全部在 failDetails 中列出
- [操作人无权限] -> 返回 403"无操作权限"

**幂等性**: 否（每次调用创建新的用户记录；重复上传同一文件，已存在的手机号会被标记为失败）

---

### 3.8 查询通讯录

**原型**: `\prototype\task-orchestration` — 通讯录页面

**接口**: `POST /v1/org/contacts/search` → `SearchContactReqVO -> ResultInfo<PageResult<ContactRespVO>>`

**前置条件**:
- 用户已登录（所有登录用户均可查看公司全员列表）

**输入** (SearchContactReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| departmentId | Long | 否 | 按部门筛选 |
| teamId | Long | 否 | 按小组筛选 |
| keyword | String | 否 | 搜索关键词，匹配姓名或手机号 |
| pageNum | Integer | 否 | 页码，默认 1 |
| pageSize | Integer | 否 | 每页条数，默认 20，最大 100 |

**输出** (PageResult\<ContactRespVO\>)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| list | List\<ContactRespVO\> | 是 | 通讯录列表 |
| pageNum | Integer | 是 | 当前页码 |
| pageSize | Integer | 是 | 每页条数 |
| total | Long | 是 | 符合条件的总记录数 |

ContactRespVO:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| userId | Long | 是 | 用户ID |
| userName | String | 是 | 姓名 |
| phone | String | 是 | 手机号（中间4位脱敏） |
| email | String | 否 | 邮箱地址 |
| avatar | String | 否 | 头像 URL |
| role | String | 是 | 岗位角色 |
| departmentId | Long | 是 | 所属部门ID |
| departmentName | String | 是 | 所属部门名称 |
| teamId | Long | 否 | 所属小组ID（未分配时为 null） |
| teamName | String | 否 | 所属小组名称（未分配时为 null） |
| status | String | 是 | 状态: ACTIVE / DISABLED |

**行为**:
1. 根据 departmentId 精确筛选。
2. 根据 teamId 精确筛选。
3. 根据 keyword 模糊匹配姓名或手机号。
4. 仅查询状态为 ACTIVE 的用户（通讯录不显示已停用人员）。
5. 按部门名称、小组名称、姓名排序。
6. 分页返回。

**后置条件**: 无副作用，只读查询。

**异常与边界**:
- [无匹配数据] -> 返回空列表，total=0
- [通讯录信息为只读] -> 前端不提供编辑入口；仅管理员可通过 3.6 添加成员 或组织管理入口修改

**幂等性**: 是（只读查询）

---

### 4. 项目管理

---

### 4.1 创建项目

**原型**: `\prototype\task-orchestration` — 项目管理页 / "创建项目"按钮 -> 创建项目表单

**接口**: `POST /v1/projects` → `CreateProjectReqVO -> ResultInfo<ProjectRespVO>`

**前置条件**:
- 用户已登录，且为项目成员（所有项目成员均可发起创建项目）
- 审批链配置已在后台由系统管理员配置完成（ApprovalConfig 表中存在对应角色的审批层级配置）

**输入** (CreateProjectReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectName | String | 是 | 项目名称，全局唯一，最长 50 字符 |
| managerId | Long | 是 | 项目负责人用户ID，从公司成员中选择，自动成为项目的最高管理者 |
| description | String | 否 | 项目描述，最长 500 字符，支持富文本 |
| startDate | String | 是 | 项目开始时间，ISO 8601 日期格式（yyyy-MM-dd） |
| endDate | String | 是 | 项目结束时间，ISO 8601 日期格式，必须晚于 startDate |
| tags | List\<String\> | 否 | 项目标签列表，用于分类筛选，每个标签最长 20 字符，最多 10 个 |

**输出** (ProjectRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 项目ID |
| projectName | String | 是 | 项目名称 |
| managerId | Long | 是 | 项目负责人用户ID |
| managerName | String | 是 | 项目负责人姓名 |
| creatorId | Long | 是 | 项目创建人用户ID |
| creatorName | String | 是 | 项目创建人姓名 |
| description | String | 否 | 项目描述 |
| startDate | String | 是 | 开始时间 |
| endDate | String | 是 | 结束时间 |
| tags | List\<String\> | 否 | 项目标签 |
| status | String | 是 | 项目状态，枚举: PENDING_APPROVAL / REJECTED / PLANNING / IN_PROGRESS / PAUSED / COMPLETED / CANCELLED |
| approvalChain | List | 否 | 审批链预览列表 |
| memberCount | Integer | 是 | 项目成员数 |
| taskCount | Integer | 是 | 任务总数 |
| createdAt | String | 是 | 创建时间，ISO 8601 格式 |
| updatedAt | String | 是 | 更新时间，ISO 8601 格式 |

approvalChain 子对象:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| level | Integer | 是 | 审批层级，从 1 开始 |
| approverId | Long | 是 | 审批人用户ID |
| approverName | String | 是 | 审批人姓名 |
| approverRole | String | 是 | 审批人角色描述 |
| status | String | 是 | 审批状态: PENDING / APPROVED / REJECTED |

**行为**:
1. 校验必填字段格式（项目名称长度、日期格式、endDate > startDate、标签数量限制）。
2. 校验项目名称全局唯一性。
3. 校验 managerId 对应的用户存在且状态为 ACTIVE。
4. 根据创建人的组织架构角色，从 ApprovalConfig 表中匹配审批链配置：
   - MEMBER（普通员工）发起 -> 审批链: 项目经理(LEVEL 1) -> 部门经理(LEVEL 2)，共两级
   - PROJECT_MANAGER（项目经理）发起 -> 审批链: 部门经理(LEVEL 1)，共一级
   - DEPT_MANAGER（部门经理）发起 -> 审批链: 上级审批（按配置，由更高层级管理者审批），级数可配置
   - ADMIN（系统管理员）不参与项目创建业务，无此操作权限
5. 解析审批链，确定各级审批人的具体人选：
   - 项目经理审批人: 从创建人所在部门查找角色为 PROJECT_MANAGER 的用户（若多人则取部门负责人指定的默认审批人，或取第一个）
   - 部门经理审批人: 创建人所属部门的负责人
   - 若审批人账号被停用，自动跳过该审批人，通知管理员，由管理员指定替代审批人
6. 创建项目记录，状态为 PENDING_APPROVAL。
7. 创建项目审批记录（ProjectApproval 表），每级审批一条记录，状态为 PENDING。
8. 自动将创建人和 managerId 添加为项目成员（ProjectMember 表）: 创建人角色为 MEMBER（或按其项目内角色），managerId 角色为 PM。
9. 通知第一级审批人（站内通知 + 邮件通知）。
10. 记录操作日志。
11. 返回 ProjectRespVO（包含审批链预览信息）。

**流程**:
```mermaid
flowchart TD
    A[用户提交创建项目] --> B{校验项目信息}
    B -->|校验失败| C[返回错误信息]
    B -->|校验通过| D{项目名称唯一?}
    D -->|否| E[返回: 项目名称已存在]
    D -->|是| F[根据创建人角色匹配审批链]
    F --> G[解析各级审批人]
    G --> H{审批人账号有效?}
    H -->|有审批人被停用| I[跳过该审批人, 通知管理员指定替代]
    H -->|全部有效| J[创建项目记录: PENDING_APPROVAL]
    I --> J
    J --> K[创建审批记录: 各级 PENDING]
    K --> L[添加创建人和负责人为项目成员]
    L --> M[通知第一级审批人]
    M --> N[返回 ProjectRespVO]
```

**项目状态流转总览** (stateDiagram):
```mermaid
stateDiagram-v2
    [*] --> 待审批: 创建项目
    待审批 --> 规划中: 审批全部通过
    待审批 --> 已驳回: 任一级驳回
    已驳回 --> 待审批: 修改后重新提交
    已驳回 --> 已取消: 放弃
    规划中 --> 进行中: 启动项目
    规划中 --> 已取消: 取消项目
    进行中 --> 已暂停: 暂停项目
    进行中 --> 已完成: 所有任务完成
    进行中 --> 已取消: 取消项目
    已暂停 --> 进行中: 恢复项目
    已完成 --> [*]
    已取消 --> [*]
```

**后置条件**: 写入 Project 表记录（status=PENDING_APPROVAL）；写入 ProjectApproval 表记录（每级审批一条）；写入 ProjectMember 表记录（创建人和负责人）；发送通知给第一级审批人；写入操作日志。

**异常与边界**:
- [项目名称重复] -> 返回"项目名称已存在，请修改"
- [项目名称超过 50 字符] -> 返回"项目名称最长50个字符"
- [结束时间早于或等于开始时间] -> 返回"结束时间必须晚于开始时间"
- [项目负责人不存在] -> 返回"指定的项目负责人不存在"
- [项目负责人已停用] -> 返回"指定的项目负责人已停用"
- [审批人账号被停用] -> 自动跳过该审批人，通知管理员；若所有审批人均被停用，返回"当前无可用的审批人，请联系管理员配置审批链"
- [审批链配置缺失（后台未配置对应角色的审批层级）] -> 返回"审批链配置缺失，请联系管理员"
- [标签数量超过 10 个] -> 返回"项目标签最多10个"
- [操作人未登录或 Token 过期] -> 返回 401

**幂等性**: 否（每次成功调用创建新的项目记录和审批记录）

**示例**:
```json
// Request
{
  "projectName": "2026年Q3产品升级项目",
  "managerId": 1005,
  "description": "Q3季度的产品功能升级和性能优化项目",
  "startDate": "2026-07-01",
  "endDate": "2026-09-30",
  "tags": ["Q3", "产品升级", "2026"]
}

// Response (success - 普通员工创建，两级审批)
{
  "code": 200,
  "message": "success",
  "data": {
    "projectId": 5001,
    "projectName": "2026年Q3产品升级项目",
    "managerId": 1005,
    "managerName": "王磊",
    "creatorId": 1012,
    "creatorName": "李小明",
    "description": "Q3季度的产品功能升级和性能优化项目",
    "startDate": "2026-07-01",
    "endDate": "2026-09-30",
    "tags": ["Q3", "产品升级", "2026"],
    "status": "PENDING_APPROVAL",
    "approvalChain": [
      {
        "level": 1,
        "approverId": 1005,
        "approverName": "王磊",
        "approverRole": "项目经理",
        "status": "PENDING"
      },
      {
        "level": 2,
        "approverId": 1002,
        "approverName": "张总监",
        "approverRole": "部门经理",
        "status": "PENDING"
      }
    ],
    "memberCount": 2,
    "taskCount": 0,
    "createdAt": "2026-06-17T10:30:00",
    "updatedAt": "2026-06-17T10:30:00"
  }
}
```

---

### 4.2 审批项目

**原型**: `\prototype\task-orchestration` — 项目管理页 / 待审批项目列表 / 审批操作面板

**接口**: `POST /v1/projects/{projectId}/approve` → `ApproveProjectReqVO -> ResultInfo<ProjectRespVO>`

**前置条件**:
- 用户已登录
- 用户为当前项目当前审批层级的指定审批人
- 项目状态为 PENDING_APPROVAL
- 当前层级的审批状态为 PENDING

**输入** (ApproveProjectReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 项目ID（path parameter 和 body 二选一，以 path 为准） |
| action | String | 是 | 审批动作，枚举: APPROVE / REJECT |
| comment | String | 条件必填 | 审批意见。action=APPROVE 时选填；action=REJECT 时必填，说明驳回原因 |

**输出** (ProjectRespVO): 结构同 4.1 输出。

**行为**:
1. 校验项目存在且状态为 PENDING_APPROVAL。
2. 校验操作人是当前层级（level 最小的 PENDING 状态审批记录）的审批人。
3. 若 action=REJECT：校验 comment 必填。
4. 更新当前层级的审批记录（ProjectApproval 表）：设置审批结果、审批意见、审批时间。
5. 若 action=APPROVE（当前级通过）：
   - 查询是否存在下一级 PENDING 审批记录：
     - 存在：通知下一级审批人（站内 + 邮件），项目保持 PENDING_APPROVAL 状态。
     - 不存在（当前为最后一级）：项目状态更新为 PLANNING，通知创建人"项目审批已全部通过"。
6. 若 action=REJECT（任一级驳回）：
   - 项目状态更新为 REJECTED。
   - 将剩余未审批的记录状态设为 SKIPPED（跳过）。
   - 通知创建人"项目审批被驳回"，附驳回原因和驳回人信息。
7. 记录操作日志（审批人、审批层级、结果、意见、时间）。
8. 返回更新后的 ProjectRespVO。

**流程**:
```mermaid
flowchart TD
    A[审批人提交审批] --> B{校验操作人权限}
    B -->|非当前审批人| C[返回: 无审批权限]
    B -->|权限正确| D{审批动作}
    D -->|APPROVE| E[更新当前级审批记录: APPROVED]
    E --> F{还有下一级审批?}
    F -->|是| G[通知下一级审批人]
    G --> H[项目保持 PENDING_APPROVAL]
    F -->|否| I[项目状态: PLANNING]
    I --> J[通知创建人: 审批已通过]
    D -->|REJECT| K[校验驳回原因必填]
    K --> L[项目状态: REJECTED]
    L --> M[剩余审批记录: SKIPPED]
    M --> N[通知创建人: 审批被驳回+原因]
    H --> O[记录操作日志, 返回结果]
    J --> O
    N --> O
```

**后置条件**: 更新 ProjectApproval 表审批记录；可能更新 Project 表状态（PLANNING 或 REJECTED）；发送通知（下一级审批人或创建人）；写入操作日志。

**异常与边界**:
- [项目不存在] -> 返回"项目不存在"
- [项目状态非 PENDING_APPROVAL] -> 返回"当前项目状态不允许审批操作"
- [操作人非当前层级审批人] -> 返回"您不是当前审批人，无权操作"
- [REJECT 但未填写 comment] -> 返回"驳回时必须填写驳回原因"
- [审批超时（72小时未处理）] -> 系统定时任务发送催办通知给审批人"项目审批待处理"提醒（此为后台定时任务行为，非本接口直接处理）
- [审批人账号在审批期间被停用] -> 系统自动跳过该审批人，通知管理员指定替代（此由 4.1 创建时的审批人校验和后台监控处理）

**幂等性**: 否（每次调用更新审批状态，不可重复操作同一条审批记录）

**示例**:
```json
// Request (approve)
{
  "action": "APPROVE",
  "comment": "项目规划合理，同意"
}

// Response (first level approved, still has next level)
{
  "code": 200,
  "message": "success",
  "data": {
    "projectId": 5001,
    "projectName": "2026年Q3产品升级项目",
    "status": "PENDING_APPROVAL",
    "approvalChain": [
      {
        "level": 1,
        "approverId": 1005,
        "approverName": "王磊",
        "approverRole": "项目经理",
        "status": "APPROVED"
      },
      {
        "level": 2,
        "approverId": 1002,
        "approverName": "张总监",
        "approverRole": "部门经理",
        "status": "PENDING"
      }
    ],
    "memberCount": 2,
    "taskCount": 0,
    "createdAt": "2026-06-17T10:30:00",
    "updatedAt": "2026-06-17T14:00:00"
  }
}

// Request (reject)
{
  "action": "REJECT",
  "comment": "项目时间规划过于激进，请重新评估工期后再提交"
}

// Response (rejected)
{
  "code": 200,
  "message": "success",
  "data": {
    "projectId": 5001,
    "projectName": "2026年Q3产品升级项目",
    "status": "REJECTED",
    "approvalChain": [
      {
        "level": 1,
        "approverId": 1005,
        "approverName": "王磊",
        "approverRole": "项目经理",
        "status": "REJECTED"
      },
      {
        "level": 2,
        "approverId": 1002,
        "approverName": "张总监",
        "approverRole": "部门经理",
        "status": "SKIPPED"
      }
    ],
    "memberCount": 2,
    "taskCount": 0,
    "createdAt": "2026-06-17T10:30:00",
    "updatedAt": "2026-06-17T14:00:00"
  }
}
```

---

### 4.3 查询项目列表

**原型**: `\prototype\task-orchestration` — 项目管理页 / 项目列表

**接口**: `POST /v1/projects/search` → `SearchProjectReqVO -> ResultInfo<PageResult<ProjectListItemVO>>`

**前置条件**:
- 用户已登录
- 数据权限过滤：普通员工仅可见自己参与的项目；项目经理可见自己管理的项目；部门经理可见本部门所有项目

**输入** (SearchProjectReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| keyword | String | 否 | 搜索关键词，匹配项目名称 |
| status | String | 否 | 项目状态筛选，枚举: PENDING_APPROVAL / REJECTED / PLANNING / IN_PROGRESS / PAUSED / COMPLETED / CANCELLED |
| tag | String | 否 | 按标签筛选 |
| managerId | Long | 否 | 按项目负责人筛选 |
| startDateFrom | String | 否 | 项目开始时间范围起（yyyy-MM-dd） |
| startDateTo | String | 否 | 项目开始时间范围止（yyyy-MM-dd） |
| sortBy | String | 否 | 排序字段，枚举: createdAt / startDate / endDate，默认 createdAt |
| sortOrder | String | 否 | 排序方向，枚举: ASC / DESC，默认 DESC |
| pageNum | Integer | 否 | 页码，默认 1 |
| pageSize | Integer | 否 | 每页条数，默认 20，最大 100 |

**输出** (PageResult\<ProjectListItemVO\>)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| list | List\<ProjectListItemVO\> | 是 | 项目列表 |
| pageNum | Integer | 是 | 当前页码 |
| pageSize | Integer | 是 | 每页条数 |
| total | Long | 是 | 符合条件的总记录数 |

ProjectListItemVO:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 项目ID |
| projectName | String | 是 | 项目名称 |
| managerId | Long | 是 | 项目负责人用户ID |
| managerName | String | 是 | 项目负责人姓名 |
| status | String | 是 | 项目状态 |
| startDate | String | 是 | 开始时间 |
| endDate | String | 是 | 结束时间 |
| tags | List\<String\> | 否 | 项目标签 |
| memberCount | Integer | 是 | 项目成员数 |
| taskCount | Integer | 是 | 任务总数 |
| completedTaskCount | Integer | 是 | 已完成任务数 |
| progress | Integer | 是 | 项目整体进度百分比（已完成任务数 / 总任务数 * 100） |
| createdAt | String | 是 | 创建时间，ISO 8601 格式 |

**行为**:
1. 根据当前用户的角色和数据权限确定可见项目范围。
2. 应用筛选条件（keyword、status、tag、managerId、日期范围）。
3. 按指定排序字段和方向排序。
4. 分页返回。

**后置条件**: 无副作用，只读查询。

**异常与边界**:
- [无匹配数据] -> 返回空列表，total=0
- [普通员工访问非参与项目] -> 数据权限过滤，不返回非参与项目（非报错，直接从结果中排除）

**幂等性**: 是（只读查询）

---

### 4.4 获取项目详情

**原型**: `\prototype\task-orchestration` — 项目管理页 / 项目详情页

**接口**: `GET /v1/projects/{projectId}` → `ResultInfo<ProjectDetailRespVO>`

**前置条件**:
- 用户已登录
- 用户有该项目的数据权限（项目成员、上级经理）

**输入**:
- projectId (Long, path parameter): 项目ID

**输出** (ProjectDetailRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 项目ID |
| projectName | String | 是 | 项目名称 |
| managerId | Long | 是 | 项目负责人用户ID |
| managerName | String | 是 | 项目负责人姓名 |
| creatorId | Long | 是 | 项目创建人用户ID |
| creatorName | String | 是 | 项目创建人姓名 |
| description | String | 否 | 项目描述 |
| startDate | String | 是 | 开始时间 |
| endDate | String | 是 | 结束时间 |
| tags | List\<String\> | 否 | 项目标签 |
| status | String | 是 | 项目状态 |
| approvalChain | List | 是 | 审批链（含各级审批状态和审批意见） |
| members | List | 是 | 项目成员列表 |
| memberCount | Integer | 是 | 项目成员数 |
| taskCount | Integer | 是 | 任务总数 |
| completedTaskCount | Integer | 是 | 已完成任务数 |
| progress | Integer | 是 | 项目整体进度 |
| launchedAt | String | 否 | 启动时间，ISO 8601 格式 |
| completedAt | String | 否 | 完成时间，ISO 8601 格式 |
| createdAt | String | 是 | 创建时间，ISO 8601 格式 |
| updatedAt | String | 是 | 更新时间，ISO 8601 格式 |

members 子对象:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| userId | Long | 是 | 用户ID |
| userName | String | 是 | 姓名 |
| avatar | String | 否 | 头像 URL |
| projectRole | String | 是 | 项目内角色: PM / LEADER / MEMBER |

approvalChain 子对象:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| level | Integer | 是 | 审批层级 |
| approverId | Long | 是 | 审批人ID |
| approverName | String | 是 | 审批人姓名 |
| approverRole | String | 是 | 审批人角色描述 |
| status | String | 是 | 审批状态: PENDING / APPROVED / REJECTED / SKIPPED |
| comment | String | 否 | 审批意见 |
| approvedAt | String | 否 | 审批时间，ISO 8601 格式 |

**行为**:
1. 根据 projectId 查询项目基本信息。
2. 校验当前用户对该项目有数据权限。
3. 关联查询审批链记录、项目成员列表。
4. 统计任务数和完成数。
5. 返回 ProjectDetailRespVO。

**后置条件**: 无副作用，只读查询。

**异常与边界**:
- [项目不存在] -> 返回"项目不存在"
- [无数据权限] -> 返回 403"无权访问该项目"

**幂等性**: 是（只读查询）

---

### 4.5 编辑项目

**原型**: `\prototype\task-orchestration` — 项目管理页 / 项目详情页 / "编辑"按钮

**接口**: `PUT /v1/projects/{projectId}` → `UpdateProjectReqVO -> ResultInfo<ProjectRespVO>`

**前置条件**:
- 用户已登录
- 用户为项目负责人或项目创建人
- 项目状态为 PLANNING 或 IN_PROGRESS 或 PAUSED（已完成和已取消不可编辑）
- REJECTED 状态下也可编辑（创建人修改后重新提交）

**输入** (UpdateProjectReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 项目ID（path parameter） |
| projectName | String | 否 | 项目名称，最长 50 字符（变更需二次确认） |
| managerId | Long | 否 | 项目负责人（变更需二次确认） |
| description | String | 否 | 项目描述，最长 500 字符 |
| startDate | String | 否 | 开始时间 |
| endDate | String | 否 | 结束时间，必须晚于 startDate |
| tags | List\<String\> | 否 | 项目标签 |

**输出** (ProjectRespVO): 结构同 4.1 输出。

**行为**:
1. 校验项目存在。
2. 校验操作人为项目负责人或项目创建人。
3. 校验项目状态允许编辑（PLANNING / IN_PROGRESS / PAUSED / REJECTED）。
4. 校验项目名称唯一性（若名称变更）。
5. 校验日期合法性（若日期变更）。
6. 更新项目记录中传入的非 null 字段。
7. 若项目名称或负责人发生变更，记录变更日志。
8. **重新提交审批（仅 REJECTED 状态下触发）**：若项目当前状态为 REJECTED，编辑保存后系统自动执行以下操作：
   - 将项目状态更新为 PENDING_APPROVAL。
   - 将所有已有的审批记录（ProjectApproval 表）重置为 PENDING 状态，清除原有审批意见和审批时间。
   - 根据创建人当前角色重新匹配审批链（若创建人角色发生变化，审批链可能改变）。
   - 通知新的第一级审批人。
   - 记录操作日志（操作类型:PROJECT_RESUBMIT）。
9. 返回更新后的 ProjectRespVO。

**后置条件**: 更新 Project 表对应字段；写入变更日志（名称/负责人变更时）。若为 REJECTED 状态下的编辑，额外触发：Project 表 status 更新为 PENDING_APPROVAL；审批记录全部重置为 PENDING；通知第一级审批人；写入重新提交日志。

**异常与边界**:
- [项目不存在] -> 返回"项目不存在"
- [非负责人或创建人操作] -> 返回 403"无编辑权限，仅项目负责人和创建人可编辑"
- [项目状态为 COMPLETED 或 CANCELLED] -> 返回"当前项目状态不允许编辑"
- [项目名称重复] -> 返回"项目名称已存在"
- [结束时间早于开始时间] -> 返回"结束时间必须晚于开始时间"
- [REJECTED 状态下重新提交时审批链配置缺失] -> 返回"审批链配置缺失，请联系管理员"

**幂等性**: 是（普通编辑：相同参数重复调用结果一致）；否（REJECTED 状态下重新提交：每次调用重置审批记录并发送通知）

---

### 4.6 删除项目

**原型**: `\prototype\task-orchestration` — 项目管理页 / 项目详情页 / "删除"按钮

**接口**: `DELETE /v1/projects/{projectId}` → `DeleteProjectReqVO -> ResultInfo<Boolean>`

**前置条件**:
- 用户已登录
- 用户为项目负责人或项目创建人
- 项目状态为 PLANNING
- 项目下无任何任务记录

**输入** (DeleteProjectReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 项目ID（path parameter） |
| confirmText | String | 是 | 确认文字，必须为"确认删除" |

**输出** (Boolean)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| data | Boolean | 是 | 操作结果，true 表示删除成功 |

**行为**:
1. 校验项目存在。
2. 校验操作人为项目负责人或项目创建人。
3. 校验项目状态为 PLANNING。
4. 校验项目下无任务记录（Task 表中无 projectId 关联的记录）。
5. 校验 confirmText 为"确认删除"。
6. 物理删除项目记录（Project 表）、项目成员记录（ProjectMember 表）、审批记录（ProjectApproval 表）。
7. 记录操作日志。
8. 返回成功。

**后置条件**: 项目及其关联记录被物理删除（不可恢复）；写入操作日志。

**异常与边界**:
- [项目不存在] -> 返回"项目不存在"
- [非负责人或创建人操作] -> 返回 403"无删除权限"
- [项目状态非 PLANNING] -> 返回"仅允许删除'规划中'状态的项目，其他状态请使用取消或归档操作"
- [项目下有任务记录] -> 返回"项目下存在任务记录，无法删除"
- [confirmText 不为"确认删除"] -> 返回"请输入'确认删除'以确认操作"

**幂等性**: 否（物理删除后再次调用返回"项目不存在"）

---

### 4.7 添加/移除项目成员

**原型**: `\prototype\task-orchestration` — 项目管理页 / 项目详情页 / 成员管理 Tab

**接口（添加）**: `POST /v1/projects/{projectId}/members` → `AddProjectMemberReqVO -> ResultInfo<Boolean>`

**接口（移除）**: `DELETE /v1/projects/{projectId}/members` → `RemoveProjectMemberReqVO -> ResultInfo<Boolean>`

**前置条件**:
- 用户已登录
- 用户为项目经理（PM，每项目仅1人）
- 项目处于任何状态均可操作（待审批、规划中、进行中、已暂停等）
- 待添加/移除的用户存在

**输入（添加）** (AddProjectMemberReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 项目ID（path parameter） |
| userIds | List\<Long\> | 是 | 待添加的用户ID列表，从组织通讯录中选择 |
| projectRole | String | 是 | 项目内角色，枚举: LEADER / MEMBER（PM 仅1人，通过创建项目或编辑项目设置） |

**输入（移除）** (RemoveProjectMemberReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 项目ID（path parameter） |
| userIds | List\<Long\> | 是 | 待移除的用户ID列表 |

**输出** (Boolean)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| data | Boolean | 是 | 操作结果，true 表示成功 |

**行为（添加）**:
1. 校验项目存在。
2. 校验操作人为该项目的项目经理（PM）。
3. 校验 userIds 中的用户均存在且状态为 ACTIVE。
4. 检查用户是否已是项目成员：已存在的跳过，不报错。
5. 批量插入 ProjectMember 记录。
6. 向新添加的成员发送"您已被加入项目{项目名称}"通知（站内 + 邮件）。
7. 记录操作日志。

**行为（移除）**:
1. 校验项目存在。
2. 校验操作人为该项目的项目经理（PM）。
3. 校验不可移除项目负责人（managerId 对应的用户）。
4. 检查待移除成员是否有未完成的任务（状态为 PENDING、IN_PROGRESS、PENDING_REVIEW）：若有，返回提示"该成员有 N 个未完成任务，请先转派或取消后再移除"，阻止移除。
5. 若无未完成任务，批量删除 ProjectMember 记录。
6. 被移除成员在该项目的已完成/已取消任务数据保留。
7. 向被移除的成员发送"您已被移出项目{项目名称}"通知。
8. 记录操作日志。

**后置条件（添加）**: 写入 ProjectMember 记录；发送通知；写入操作日志。

**后置条件（移除）**: 删除 ProjectMember 记录；受影响任务标记处理；发送通知；写入操作日志。

**异常与边界**:
- [操作人非该项目的项目经理] → 返回 403"仅项目经理可管理项目成员"
- [项目状态为 COMPLETED 或 CANCELLED] → 添加允许，移除返回"项目已结束，无法移除成员"
- [用户已是项目成员] → 跳过，不重复添加（不报错）
- [移除项目负责人] → 返回"不可移除项目负责人，如需变更请先编辑项目负责人"
- [移除的成员有未完成任务] → 返回"该成员有 N 个未完成任务，请先转派或取消后再移除"
- [用户不存在] → 返回"用户ID {id} 不存在"
- [用户已停用] → 返回"用户 {name} 已停用，无法添加"

**幂等性**: 添加-是（重复添加同一用户不产生副作用）；移除-是（重复移除同一用户不报错）

---

### 4.8 启动项目

**原型**: `\prototype\task-orchestration` — 项目管理页 / 项目详情页 / "启动项目"按钮

**接口**: `POST /v1/projects/{projectId}/launch` → `ResultInfo<ProjectRespVO>`

**前置条件**:
- 用户已登录
- 用户为项目负责人或项目创建人
- 项目状态为 PLANNING
- 项目已至少添加 1 名项目成员
- 项目开始时间 <= 当前日期

**输入**:
- projectId (Long, path parameter): 项目ID

**输出** (ProjectRespVO): 结构同 4.1 输出（status 变为 IN_PROGRESS）。

**行为**:
1. 校验项目存在且状态为 PLANNING。
2. 校验操作人为项目负责人或项目创建人。
3. 校验项目已至少有 1 名项目成员（ProjectMember 记录数 >= 1）。
4. 校验项目开始时间 <= 当前日期。
5. 更新项目状态为 IN_PROGRESS，记录启动时间（launchedAt = 当前时间）。
6. 项目下所有"待处理"（PENDING）状态的任务可以被负责人开始执行。
7. 向所有项目成员发送"项目已启动"通知（站内 + 邮件）。
8. 记录操作日志（操作类型:PROJECT_LAUNCH、操作人、时间）。
9. 返回更新后的 ProjectRespVO。

**流程**:
```mermaid
flowchart TD
    A[操作人点击启动项目] --> B{校验项目状态=PLANNING}
    B -->|否| C[返回: 当前状态不允许启动]
    B -->|是| D{校验操作人权限}
    D -->|非负责人/创建人| E[返回: 无操作权限]
    D -->|权限正确| F{项目有成员?}
    F -->|无成员| G[返回: 请先添加至少1名项目成员]
    F -->|有成员| H{开始时间已到?}
    H -->|未到| I[返回: 项目开始时间未到]
    H -->|已到| J[项目状态: IN_PROGRESS]
    J --> K[记录启动时间]
    K --> L[通知所有项目成员: 项目已启动]
    L --> M[记录操作日志]
    M --> N[返回 ProjectRespVO]
```

**后置条件**: Project 表 status 更新为 IN_PROGRESS，launchedAt 记录启动时间；所有待处理任务可开始执行；向所有项目成员发送启动通知；写入操作日志。

**异常与边界**:
- [项目无成员] -> 返回"请先添加至少 1 名项目成员"
- [开始时间未到] -> 返回"项目开始时间为 {startDate}，未到启动时间"
- [非负责人/创建人操作] -> 返回 403"无操作权限，仅项目负责人或创建人可启动项目"
- [项目状态非 PLANNING] -> 返回"当前项目状态不允许启动"

**幂等性**: 否（每次调用更新状态和时间；但重复调用时因状态校验会阻止，返回"当前项目状态不允许启动"）

**示例**:
```json
// Request: POST /v1/projects/5001/launch
// (no request body)

// Response (success)
{
  "code": 200,
  "message": "success",
  "data": {
    "projectId": 5001,
    "projectName": "2026年Q3产品升级项目",
    "managerId": 1005,
    "managerName": "王磊",
    "creatorId": 1012,
    "creatorName": "李小明",
    "description": "Q3季度的产品功能升级和性能优化项目",
    "startDate": "2026-07-01",
    "endDate": "2026-09-30",
    "tags": ["Q3", "产品升级", "2026"],
    "status": "IN_PROGRESS",
    "approvalChain": [
      {
        "level": 1,
        "approverId": 1005,
        "approverName": "王磊",
        "approverRole": "项目经理",
        "status": "APPROVED"
      },
      {
        "level": 2,
        "approverId": 1002,
        "approverName": "张总监",
        "approverRole": "部门经理",
        "status": "APPROVED"
      }
    ],
    "memberCount": 8,
    "taskCount": 15,
    "createdAt": "2026-06-17T10:30:00",
    "updatedAt": "2026-07-01T09:00:00"
  }
}
```

---

### 4.9 暂停项目

**原型**: `\prototype\task-orchestration` — 项目管理页 / 项目详情页 / "暂停项目"按钮

**接口**: `POST /v1/projects/{projectId}/pause` → `PauseProjectReqVO -> ResultInfo<ProjectRespVO>`

**前置条件**:
- 用户已登录
- 用户为项目负责人
- 项目状态为 IN_PROGRESS

**输入** (PauseProjectReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 项目ID（path parameter） |
| reason | String | 是 | 暂停原因，必填，最长 200 字符。如"等待外部资源""需求变更待确认"等 |

**输出** (ProjectRespVO): 结构同 4.1 输出（status 变为 PAUSED）。

**行为**:
1. 校验项目存在且状态为 IN_PROGRESS。
2. 校验操作人为项目负责人。
3. 校验 reason 非空。
4. 更新项目状态为 PAUSED，记录暂停原因和暂停时间。
5. 暂停后对任务的影响：
   - 所有"待处理"（PENDING）和"进行中"（IN_PROGRESS）状态的任务被冻结：负责人不可更新进度、不可提交完成。
   - "已完成"（COMPLETED）和"已取消"（CANCELLED）的任务不受影响，数据保留。
   - "待审批"（PENDING_APPROVAL）状态的任务仍可被项目经理审批。
   - 不可创建新任务。
6. 向所有项目成员发送"项目已暂停"通知，通知中附暂停原因（站内 + 邮件）。
7. 记录操作日志（操作类型:PROJECT_PAUSE、操作人、暂停原因、时间）。
8. 返回更新后的 ProjectRespVO。

**后置条件**: Project 表 status 更新为 PAUSED，暂停原因和时间被记录；进行中的任务被冻结（不可更新进度/提交完成）；不可创建新任务；向所有项目成员发送暂停通知（含原因）；写入操作日志。

**异常与边界**:
- [未填写暂停原因] -> 返回"请填写暂停原因"
- [非项目负责人操作] -> 返回 403"无操作权限，仅项目负责人可暂停项目"
- [项目状态非 IN_PROGRESS] -> 返回"当前项目状态不允许暂停"

**幂等性**: 否（每次调用更新状态；但重复调用因状态校验会阻止）

---

### 4.10 恢复项目

**原型**: `\prototype\task-orchestration` — 项目管理页 / 项目详情页 / "恢复项目"按钮

**接口**: `POST /v1/projects/{projectId}/resume` → `ResultInfo<ProjectRespVO>`

**前置条件**:
- 用户已登录
- 用户为项目负责人
- 项目状态为 PAUSED

**输入**:
- projectId (Long, path parameter): 项目ID

**输出** (ProjectRespVO): 结构同 4.1 输出（status 变为 IN_PROGRESS）。

**行为**:
1. 校验项目存在且状态为 PAUSED。
2. 校验操作人为项目负责人。
3. 更新项目状态为 IN_PROGRESS。
4. 所有被冻结的任务自动解冻，恢复正常执行状态（PENDING 和 IN_PROGRESS 状态的任务恢复可操作）。
5. 冻结期间的任务截止时间不自动顺延，如需要由项目经理手动调整。
6. 向所有项目成员发送"项目已恢复"通知（站内 + 邮件）。
7. 记录操作日志（操作类型:PROJECT_RESUME、操作人、暂停时长、冻结任务数、时间）。
8. 返回更新后的 ProjectRespVO。

**后置条件**: Project 表 status 更新为 IN_PROGRESS；被冻结的任务自动解冻恢复执行；向所有项目成员发送恢复通知；写入操作日志。

**异常与边界**:
- [非项目负责人操作] -> 返回 403"无操作权限，仅项目负责人可恢复项目"
- [项目状态非 PAUSED] -> 返回"当前项目状态不允许恢复"

**幂等性**: 否（每次调用更新状态；但重复调用因状态校验会阻止）

---

### 4.11 取消项目

**原型**: `\prototype\task-orchestration` — 项目管理页 / 项目详情页 / "取消项目"按钮

**接口**: `POST /v1/projects/{projectId}/cancel` → `CancelProjectReqVO -> ResultInfo<ProjectRespVO>`

**前置条件**:
- 用户已登录
- 用户为项目负责人或部门经理（项目所属部门的经理）
- 项目状态为 PLANNING 或 IN_PROGRESS

**输入** (CancelProjectReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 项目ID（path parameter） |
| reason | String | 是 | 取消原因，必填，最长 500 字符 |
| confirmText | String | 是 | 确认文字，必须为"确认取消" |

**输出** (ProjectRespVO): 结构同 4.1 输出（status 变为 CANCELLED）。

**行为**:
1. 校验项目存在且状态为 PLANNING 或 IN_PROGRESS。
2. 校验操作人为项目负责人或项目所属部门的部门经理。
3. 校验 reason 非空。
4. 校验 confirmText 为"确认取消"。
5. 统计当前项目下各状态任务数量（用于前端二次确认面板展示，此为前端行为，后端不阻塞）。
6. 更新项目状态为 CANCELLED。
7. 批量处理项目下的未完成任务：
   - "待处理"（PENDING）-> 自动变为"已取消"（CANCELLED）
   - "进行中"（IN_PROGRESS）-> 自动变为"已取消"（CANCELLED）
   - "待验收"（PENDING_REVIEW）-> 自动变为"已取消"（CANCELLED）
   - "待审批"（PENDING_APPROVAL）-> 自动变为"已取消"（CANCELLED）
   - "已暂停"（PAUSED）-> 自动变为"已取消"（CANCELLED）
   - "已完成"（COMPLETED）-> 不受影响，数据保留
8. 项目不可再创建新任务、不可编辑信息。
9. 向所有项目成员发送"项目已取消"通知，通知中附取消原因（站内 + 邮件）。
10. 记录操作日志（操作类型:PROJECT_CANCEL、操作人、取消原因、影响任务数、时间）。
11. 返回更新后的 ProjectRespVO。

**流程**:
```mermaid
flowchart TD
    A[操作人点击取消项目] --> B{校验项目状态}
    B -->|非PLANNING/IN_PROGRESS| C[返回: 当前状态不允许取消]
    B -->|状态正确| D{校验操作人权限}
    D -->|非负责人/部门经理| E[返回: 无操作权限]
    D -->|权限正确| F{校验取消原因和确认文字}
    F -->|不满足| G[返回: 请填写完整信息]
    F -->|满足| H[项目状态: CANCELLED]
    H --> I[未完成任务批量取消]
    I --> J[已完成任务保留]
    J --> K[禁止创建新任务和编辑]
    K --> L[通知所有成员: 项目已取消+原因]
    L --> M[记录操作日志]
    M --> N[返回 ProjectRespVO]
```

**后置条件**: Project 表 status 更新为 CANCELLED；所有未完成任务批量变为 CANCELLED；已完成任务数据保留；项目进入只读状态；向所有项目成员发送取消通知（含原因）；写入操作日志。

**异常与边界**:
- [未填写取消原因] -> 返回"请填写取消原因"
- [确认文字不为"确认取消"] -> 返回"请输入'确认取消'以确认操作"
- [非负责人/部门经理操作] -> 返回 403"无操作权限，仅项目负责人或部门经理可取消项目"
- [项目状态为 PENDING_APPROVAL / REJECTED / PAUSED / COMPLETED / CANCELLED] -> 返回"当前项目状态不允许取消操作"
- [项目下无未完成任务] -> 正常执行取消，仅更新项目状态，无需处理任务

**幂等性**: 否（每次调用更新状态和任务；但重复调用因状态校验会阻止）

**与"放弃项目"的区别**:

| 维度 | 取消项目 (4.11) | 放弃项目 (4.12) |
|------|---------|---------|
| 触发状态 | PLANNING / IN_PROGRESS | REJECTED |
| 操作人 | 项目负责人 / 部门经理 | 项目创建人 |
| 是否影响任务 | 有，未完成任务自动取消 | 无，已驳回状态下尚无任务 |
| 确认方式 | 需输入原因 + 确认文字"确认取消" | 仅需二次确认 |

---

### 4.12 放弃项目

**原型**: `\prototype\task-orchestration` — 项目管理页 / 项目详情页 / "放弃项目"按钮

**接口**: `POST /v1/projects/{projectId}/abandon` → `ResultInfo<ProjectRespVO>`

**前置条件**:
- 用户已登录
- 用户为项目创建人
- 项目状态为 REJECTED（审批被驳回）

**输入**:
- projectId (Long, path parameter): 项目ID

**输出** (ProjectRespVO): 结构同 4.1 输出（status 变为 CANCELLED）。

**行为**:
1. 校验项目存在且状态为 REJECTED。
2. 校验操作人为项目创建人（creatorId）。
3. 更新项目状态为 CANCELLED。
4. 由于"已驳回"状态下项目尚未正式创建成功，不存在任务数据，因此无需处理任务。
5. 记录操作日志（操作类型:PROJECT_ABANDON、操作人、时间）。
6. 返回更新后的 ProjectRespVO。

**后置条件**: Project 表 status 更新为 CANCELLED；写入操作日志。

**异常与边界**:
- [非创建人操作] -> 返回 403"无操作权限，仅项目创建人可放弃项目"
- [项目状态非 REJECTED] -> 返回"当前项目状态不允许放弃操作"
- [项目不存在] -> 返回"项目不存在"

**幂等性**: 否（每次调用更新状态；但重复调用因状态校验会阻止）

---

### 4.13 获取项目概览

**原型**: `\prototype\task-orchestration` — 项目管理页 / 项目概览页（Dashboard）

**接口**: `GET /v1/projects/{projectId}/overview` → `ResultInfo<ProjectOverviewRespVO>`

**前置条件**:
- 用户已登录
- 用户有该项目的数据权限

**输入**:
- projectId (Long, path parameter): 项目ID

**输出** (ProjectOverviewRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 项目ID |
| projectName | String | 是 | 项目名称 |
| status | String | 是 | 项目状态 |
| managerId | Long | 是 | 项目负责人用户ID |
| managerName | String | 是 | 项目负责人姓名 |
| startDate | String | 是 | 开始时间 |
| endDate | String | 是 | 结束时间 |
| memberCount | Integer | 是 | 项目成员数 |
| taskStats | TaskStatsVO | 是 | 任务统计（按状态分布） |
| progress | Integer | 是 | 项目整体进度百分比 |
| recentActivities | List | 是 | 最近活动时间线（最近 10 条） |
| upcomingTasks | List | 是 | 即将到期任务列表（7天内到期） |

TaskStatsVO:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| total | Integer | 是 | 任务总数 |
| pending | Integer | 是 | 待处理数 |
| inProgress | Integer | 是 | 进行中数 |
| pendingReview | Integer | 是 | 待验收数 |
| completed | Integer | 是 | 已完成数 |
| cancelled | Integer | 是 | 已取消数 |
| paused | Integer | 是 | 已暂停数 |
| overdue | Integer | 是 | 已逾期数（截止时间已过且未完成的任务数） |

recentActivities 子对象:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| activityId | Long | 是 | 活动ID |
| activityType | String | 是 | 活动类型: TASK_CREATED / TASK_COMPLETED / STATUS_CHANGED / COMMENT_ADDED / MEMBER_ADDED 等 |
| description | String | 是 | 活动描述文本 |
| operatorName | String | 是 | 操作人姓名 |
| createdAt | String | 是 | 活动时间，ISO 8601 格式 |

upcomingTasks 子对象:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务ID |
| taskName | String | 是 | 任务名称 |
| assigneeName | String | 是 | 负责人姓名 |
| dueDate | String | 是 | 截止时间 |
| priority | String | 是 | 优先级: URGENT / HIGH / MEDIUM / LOW |
| progress | Integer | 是 | 当前进度百分比 |
| status | String | 是 | 任务状态 |

**行为**:
1. 校验项目存在且用户有数据权限。
2. 查询项目基本信息。
3. 统计任务按状态分布（TaskStatsVO）。
4. 计算项目整体进度（已完成任务数 / 总任务数 * 100，无任务时为 0）。
5. 查询最近 10 条项目活动日志（ProjectLog / TaskLog），按时间倒序。
6. 查询 7 天内即将到期且未完成的任务列表，按截止时间升序。
7. 返回 ProjectOverviewRespVO。

**后置条件**: 无副作用，只读查询。

**异常与边界**:
- [项目不存在] -> 返回"项目不存在"
- [无数据权限] -> 返回 403"无权访问该项目"
- [项目下无任务] -> taskStats 各字段为 0，progress 为 0，upcomingTasks 为空列表
- [无近期活动] -> recentActivities 为空列表

**幂等性**: 是（只读查询）

---

### 5. 任务管理

> 覆盖任务的创建、审批、指派、执行、验收全生命周期管理。所有项目成员均可创建任务，审批统一为一级（项目经理）。

#### 任务状态流转总览

```mermaid
stateDiagram-v2
    [*] --> 待审批: 普通员工创建任务
    [*] --> 待处理: 经理/组长创建任务
    待审批 --> 待处理: 项目经理审批通过
    待审批 --> 已驳回: 项目经理审批驳回
    已驳回 --> 待审批: 修改后重新提交
    已驳回 --> 已取消: 放弃任务
    待处理 --> 进行中: 开始执行
    进行中 --> 待验收: 提交完成
    进行中 --> 已暂停: 暂停任务
    已暂停 --> 进行中: 恢复执行
    待验收 --> 已完成: 验收通过
    待验收 --> 进行中: 验收驳回（需返工）
    待处理 --> 已取消: 取消任务
    进行中 --> 已取消: 取消任务
    已完成 --> [*]
    已取消 --> [*]
```

**状态详细说明**：

| 状态 | 枚举值 | 说明 | 允许的操作 |
|------|--------|------|-----------|
| 待审批 | PENDING_APPROVAL | 普通员工创建的任务等待项目经理审批 | 审批通过、审批驳回、取消 |
| 待处理 | PENDING | 已创建/已审批，等待负责人开始执行 | 开始执行、取消、编辑 |
| 进行中 | IN_PROGRESS | 负责人正在执行任务 | 更新进度、添加备注、提交完成、暂停、取消 |
| 已暂停 | PAUSED | 任务临时暂停 | 恢复执行、取消 |
| 待验收 | PENDING_REVIEW | 负责人提交完成，等待项目经理验收 | 验收通过、验收驳回 |
| 已完成 | COMPLETED | 项目经理确认任务完成 | 仅查看 |
| 已驳回 | REJECTED | 审批被驳回 | 修改后重新提交、放弃 |
| 已取消 | CANCELLED | 任务被取消 | 仅查看 |
| 已逾期 | OVERDUE | 子状态，叠加在"进行中/待处理"上 | 按原状态执行 + 逾期标记 |

---

### 5.1 创建任务

**原型**: `\prototype\task-orchestration` — 项目详情页 / 任务列表页 / 创建任务弹窗

**接口**: `POST /v1/task/tasks/create` → `CreateTaskReqVO → ResultInfo<CreateTaskRespVO>`

**前置条件**:
- 用户已登录且属于该项目的成员（PM / LEADER / MEMBER 任一角色）
- 所属项目状态为"规划中"、"进行中"或"已暂停"（已暂停时仅限 PM/LEADER 创建）
- 项目未被取消或完成

**输入** (CreateTaskReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 所属项目 ID |
| taskName | String | 是 | 任务名称，最长 100 字符 |
| description | String | 否 | 任务描述，最长 2000 字符，支持富文本（加粗、列表、链接） |
| assigneeIds | List\<Long\> | 是 | 任务负责人 ID 列表，至少 1 人，可多人共同负责 |
| collaboratorIds | List\<Long\> | 否 | 协作人 ID 列表，参与但不承担主要责任 |
| startTime | String | 是 | 开始时间，ISO 8601 格式 |
| endTime | String | 是 | 截止时间，ISO 8601 格式，必须晚于开始时间 |
| estimatedHours | Double | 否 | 预估工时（小时），支持 0.5 的倍数（如 0.5, 1, 1.5, 2） |
| priority | String | 是 | 优先级枚举：URGENT / HIGH / MEDIUM / LOW，默认 MEDIUM |
| labels | List\<String\> | 否 | 自定义标签列表 |
| attachmentId | Long | 否 | 附件文件 ID（先通过文件上传接口获取），单个文件 ≤ 20MB |
| dependencies | List\<TaskDependencyItemVO\> | 否 | 任务依赖关系列表（非必填），详见 5.11 |

**TaskDependencyItemVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| predecessorTaskId | Long | 是 | 前置任务 ID |
| dependencyType | String | 是 | 依赖类型：FS / FF / SS / SF |

**输出** (CreateTaskRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 新创建的任务 ID |
| status | String | 是 | 任务状态：PENDING（PM/LEADER 创建）或 PENDING_APPROVAL（普通员工创建） |
| createdAt | String | 是 | 创建时间，ISO 8601 |

**行为**:
1. 校验用户是否为项目成员，且项目处于允许创建任务的状态。
2. 校验任务字段合法性：名称长度、时间范围（endTime > startTime）、预估工时为 0.5 倍数等。
3. 若填写了依赖关系，执行循环依赖检测（DFS/BFS 遍历依赖图），存在环则阻止创建。
4. 写入 Task 表，状态根据创建人角色自动判定：
   - 创建人项目角色为 PM 或 LEADER → 状态设为 PENDING（待处理），跳过审批。
   - 创建人项目角色为 MEMBER → 状态设为 PENDING_APPROVAL（待审批）。
5. 写入 TaskAssignee 表（多负责人场景写入多条记录）。
6. 写入 TaskCollaborator 表（如有协作人）。
7. 写入 TaskDependency 表（如有依赖关系）。
8. 写入 TaskLog（操作日志：创建任务）。
9. 若状态为 PENDING_APPROVAL，向该项目的任一项目经理发送审批通知（站内 + 邮件）。
10. 向所有任务负责人发送任务指派通知（站内 + 邮件）。
11. 向所有协作人发送协作人变更通知（站内）。

**流程**:

```mermaid
flowchart TD
    A[用户提交创建任务] --> B{校验项目成员身份}
    B -->|非成员| B1[返回错误: 非项目成员]
    B -->|成员| C{校验项目状态}
    C -->|已完成/已取消| C1[返回错误: 项目不允许创建任务]
    C -->|允许| D{校验字段合法性}
    D -->|不合法| D1[返回错误: 字段校验失败]
    D -->|合法| E{有依赖关系?}
    E -->|是| F{循环依赖检测}
    F -->|存在环| F1[返回错误: 检测到循环依赖]
    F -->|无环| G{判断创建人角色}
    E -->|否| G
    G -->|PM/LEADER| H[状态: PENDING 待处理]
    G -->|MEMBER| I[状态: PENDING_APPROVAL 待审批]
    H --> J[写入 Task / Assignee / Collaborator / Dependency]
    I --> J
    J --> K[写入操作日志]
    K --> L{需要审批?}
    L -->|是| M[通知项目经理审批]
    L -->|否| N[通知任务负责人]
    M --> N
    N --> O[返回任务 ID 和状态]
```

**后置条件**:
- 写入 task 表、task_assignee 表、task_collaborator 表（如有）、task_dependency 表（如有）、task_log 表。
- 若需审批，写入 notification 表通知项目经理；通知任务负责人和协作人。

**异常与边界**:
- [用户非项目成员] → 返回 `ResultInfo(code=40301, message="非项目成员，无权创建任务")`
- [项目状态为已完成或已取消] → 返回 `ResultInfo(code=40302, message="项目已结束，无法创建任务")`
- [项目名称为空或超长] → 返回 `ResultInfo(code=40001, message="任务名称不能为空且长度不超过100字符")`
- [截止时间早于或等于开始时间] → 返回 `ResultInfo(code=40002, message="截止时间必须晚于开始时间")`
- [预估工时非 0.5 倍数] → 返回 `ResultInfo(code=40003, message="预估工时必须为0.5的倍数")`
- [负责人列表为空] → 返回 `ResultInfo(code=40004, message="至少指定一名任务负责人")`
- [检测到循环依赖] → 返回 `ResultInfo(code=40005, message="检测到循环依赖，请检查依赖关系")`
- [附件超过 20MB] → 返回 `ResultInfo(code=40006, message="附件大小不能超过20MB")`
- [assigneeId 指向的用户不在项目中] → 返回 `ResultInfo(code=40007, message="任务负责人必须是项目成员")`

**幂等性**: 否 — 每次调用创建新的任务记录。

**示例**:

```json
// Request
{
  "projectId": 1001,
  "taskName": "完成用户登录模块开发",
  "description": "包含密码登录和验证码登录两种方式的前后端开发",
  "assigneeIds": [2001, 2002],
  "collaboratorIds": [2003],
  "startTime": "2026-06-20T09:00:00",
  "endTime": "2026-07-05T18:00:00",
  "estimatedHours": 40.0,
  "priority": "HIGH",
  "labels": ["开发", "后端", "前端"],
  "attachmentId": 50001,
  "dependencies": []
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": 30001,
    "status": "PENDING",
    "createdAt": "2026-06-17T14:30:00"
  }
}
```

---

### 5.2 审批任务

**原型**: `\prototype\task-orchestration` — 任务审批列表页 / 审批操作弹窗

**接口**: `POST /v1/task/tasks/approve` → `ApproveTaskReqVO → ResultInfo<ApproveTaskRespVO>`

**前置条件**:
- 用户已登录且为该项目的项目经理（PM 角色）
- 目标任务存在且状态为 PENDING_APPROVAL

**输入** (ApproveTaskReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 待审批的任务 ID |
| action | String | 是 | 审批动作：APPROVE（通过）/ REJECT（驳回） |
| rejectReason | String | 条件必填 | 驳回原因，action=REJECT 时必填，最长 500 字符 |

**输出** (ApproveTaskRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| status | String | 是 | 审批后任务状态：PENDING（通过）/ REJECTED（驳回） |
| approvedAt | String | 是 | 审批操作时间，ISO 8601 |

**行为**:
1. 校验用户是否为该项目的 PM。
2. 校验任务当前状态为 PENDING_APPROVAL。
3. 若 action=APPROVE：将任务状态更新为 PENDING（待处理）。
4. 若 action=REJECT：校验 rejectReason 非空，将任务状态更新为 REJECTED（已驳回）。
5. 写入 TaskLog（操作日志：审批通过/驳回，附驳回原因）。
6. 向任务创建人发送审批结果通知（站内 + 邮件），驳回时通知中包含驳回原因。

**后置条件**:
- 更新 task 表 status 字段。
- 写入 task_log 表。
- 写入 notification 表通知创建人。

**异常与边界**:
- [用户非项目 PM] → 返回 `ResultInfo(code=40303, message="仅项目经理可审批任务")`
- [任务状态非 PENDING_APPROVAL] → 返回 `ResultInfo(code=40010, message="任务当前状态不允许审批操作")`
- [action=REJECT 且 rejectReason 为空] → 返回 `ResultInfo(code=40011, message="驳回时必须填写驳回原因")`
- [任务不存在] → 返回 `ResultInfo(code=40401, message="任务不存在")`

**幂等性**: 是 — 对同一任务重复调用审批接口，若任务已非 PENDING_APPROVAL 状态则直接返回当前状态，不产生副作用。

**示例**:

```json
// Request — 通过
{
  "taskId": 30002,
  "action": "APPROVE",
  "rejectReason": null
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": 30002,
    "status": "PENDING",
    "approvedAt": "2026-06-17T15:00:00"
  }
}

// Request — 驳回
{
  "taskId": 30003,
  "action": "REJECT",
  "rejectReason": "任务描述不够清晰，请补充具体的验收标准"
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": 30003,
    "status": "REJECTED",
    "approvedAt": "2026-06-17T15:05:00"
  }
}
```

---

### 5.3 查询任务列表

**原型**: `\prototype\task-orchestration` — 任务列表页 / 筛选栏

**接口**: `POST /v1/task/tasks/list` → `QueryTaskListReqVO → ResultInfo<PageResult<TaskListRespVO>>`

**前置条件**:
- 用户已登录
- 用户对查询范围具有数据权限（普通员工仅查看自己参与的任务，PM 查看所属项目任务，部门经理查看本部门任务）

**输入** (QueryTaskListReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 否 | 所属项目 ID，不传则查询用户参与的所有项目 |
| status | String | 否 | 任务状态筛选枚举值，如 PENDING / IN_PROGRESS / PENDING_REVIEW / COMPLETED 等 |
| priority | String | 否 | 优先级筛选：URGENT / HIGH / MEDIUM / LOW |
| assigneeId | Long | 否 | 负责人 ID 筛选 |
| startDateFrom | String | 否 | 开始时间范围-起，ISO 8601 |
| startDateTo | String | 否 | 开始时间范围-止，ISO 8601 |
| endDateFrom | String | 否 | 截止时间范围-起，ISO 8601 |
| endDateTo | String | 否 | 截止时间范围-止，ISO 8601 |
| labels | List\<String\> | 否 | 标签筛选列表（AND 逻辑） |
| keyword | String | 否 | 关键词搜索，匹配任务名称和描述，最长 100 字符 |
| pageNum | Integer | 是 | 页码，从 1 开始 |
| pageSize | Integer | 是 | 每页条数，默认 20，最大 100 |

**输出** (TaskListRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| taskName | String | 是 | 任务名称 |
| projectId | Long | 是 | 所属项目 ID |
| projectName | String | 是 | 所属项目名称 |
| assignees | List\<UserBriefVO\> | 是 | 负责人列表（id, name, avatar） |
| priority | String | 是 | 优先级枚举值 |
| status | String | 是 | 任务状态枚举值 |
| startTime | String | 是 | 开始时间 |
| endTime | String | 是 | 截止时间 |
| progress | Integer | 是 | 进度百分比（0-100） |
| subtaskTotal | Integer | 是 | 子任务总数 |
| subtaskCompleted | Integer | 是 | 已完成子任务数 |
| isOverdue | Boolean | 是 | 是否逾期标记 |
| isBlocked | Boolean | 是 | 是否被依赖阻塞标记 |
| createdAt | String | 是 | 创建时间 |

**UserBriefVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| userId | Long | 是 | 用户 ID |
| name | String | 是 | 用户姓名 |
| avatar | String | 否 | 头像 URL |

**行为**:
1. 根据当前登录用户的数据权限过滤查询范围。
2. 按照筛选条件构建查询，支持多条件组合。
3. 默认按截止时间升序排序。
4. 返回分页结果，包含逾期标记和阻塞标记的实时计算。

**后置条件**: 无副作用，仅读取数据。

**异常与边界**:
- [pageNum < 1] → 自动修正为 1
- [pageSize > 100] → 自动修正为 100
- [无匹配数据] → 返回空列表，total=0
- [用户无任何项目权限] → 返回空列表，total=0

**幂等性**: 是 — 查询操作不产生副作用。

**示例**:

```json
// Request
{
  "projectId": 1001,
  "status": "IN_PROGRESS",
  "priority": null,
  "assigneeId": null,
  "startDateFrom": null,
  "startDateTo": null,
  "endDateFrom": "2026-06-01T00:00:00",
  "endDateTo": "2026-07-31T23:59:59",
  "labels": ["开发"],
  "keyword": null,
  "pageNum": 1,
  "pageSize": 20
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "pageNum": 1,
    "pageSize": 20,
    "total": 45,
    "list": [
      {
        "taskId": 30001,
        "taskName": "完成用户登录模块开发",
        "projectId": 1001,
        "projectName": "统一任务管理平台",
        "assignees": [
          { "userId": 2001, "name": "张三", "avatar": "https://cdn.example.com/avatar/2001.jpg" }
        ],
        "priority": "HIGH",
        "status": "IN_PROGRESS",
        "startTime": "2026-06-20T09:00:00",
        "endTime": "2026-07-05T18:00:00",
        "progress": 60,
        "subtaskTotal": 3,
        "subtaskCompleted": 1,
        "isOverdue": false,
        "isBlocked": false,
        "createdAt": "2026-06-17T14:30:00"
      }
    ]
  }
}
```

---

### 5.4 获取任务详情

**原型**: `\prototype\task-orchestration` — 任务详情页

**接口**: `GET /v1/task/tasks/detail` → `ResultInfo<TaskDetailRespVO>`

**前置条件**:
- 用户已登录
- 用户对该任务具有查看权限（任务所在项目的成员，或上级数据权限覆盖）

**输入** (Query Parameters)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |

**输出** (TaskDetailRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| taskName | String | 是 | 任务名称 |
| description | String | 否 | 任务描述（富文本） |
| projectId | Long | 是 | 所属项目 ID |
| projectName | String | 是 | 所属项目名称 |
| creatorId | Long | 是 | 创建人 ID |
| creatorName | String | 是 | 创建人姓名 |
| assignees | List\<UserBriefVO\> | 是 | 负责人列表 |
| collaborators | List\<UserBriefVO\> | 是 | 协作人列表 |
| startTime | String | 是 | 开始时间 |
| endTime | String | 是 | 截止时间 |
| estimatedHours | Double | 否 | 预估工时（小时） |
| actualTotalHours | Double | 是 | 累计实际耗时（小时），系统自动累加 |
| priority | String | 是 | 优先级枚举值 |
| status | String | 是 | 任务状态枚举值 |
| progress | Integer | 是 | 进度百分比 |
| labels | List\<String\> | 是 | 标签列表 |
| attachment | AttachmentVO | 否 | 附件信息 |
| isOverdue | Boolean | 是 | 是否逾期 |
| isBlocked | Boolean | 是 | 是否被阻塞 |
| subtasks | List\<SubtaskRespVO\> | 是 | 子任务列表 |
| dependencies | List\<DependencyRespVO\> | 是 | 依赖关系列表 |
| timeLogs | List\<TimeLogRespVO\> | 是 | 耗时记录列表（最近 10 条） |
| comments | List\<CommentRespVO\> | 是 | 备注列表（最近 20 条，按时间倒序） |
| logs | List\<TaskLogRespVO\> | 是 | 操作日志列表（最近 20 条，按时间倒序） |
| createdAt | String | 是 | 创建时间 |
| updatedAt | String | 是 | 最后更新时间 |

**AttachmentVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| attachmentId | Long | 是 | 附件 ID |
| fileName | String | 是 | 文件名 |
| fileSize | Long | 是 | 文件大小（字节） |
| downloadUrl | String | 是 | 下载链接 |

**SubtaskRespVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 子任务 ID |
| taskName | String | 是 | 子任务名称 |
| assignees | List\<UserBriefVO\> | 是 | 负责人列表 |
| status | String | 是 | 子任务状态 |
| progress | Integer | 是 | 进度百分比 |
| startTime | String | 是 | 开始时间 |
| endTime | String | 是 | 截止时间 |
| estimatedHours | Double | 否 | 预估工时 |
| actualTotalHours | Double | 是 | 累计实际耗时 |

**DependencyRespVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| dependencyId | Long | 是 | 依赖记录 ID |
| predecessorTaskId | Long | 是 | 前置任务 ID |
| predecessorTaskName | String | 是 | 前置任务名称 |
| predecessorStatus | String | 是 | 前置任务状态 |
| dependencyType | String | 是 | 依赖类型：FS / FF / SS / SF |

**TimeLogRespVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| logId | Long | 是 | 耗时记录 ID |
| userId | Long | 是 | 操作人 ID |
| userName | String | 是 | 操作人姓名 |
| hours | Double | 是 | 本次耗时（小时） |
| cumulativeHours | Double | 是 | 累计耗时（小时） |
| progressAt | Integer | 是 | 记录时的进度值 |
| recordedAt | String | 是 | 记录时间 |

**CommentRespVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| commentId | Long | 是 | 备注 ID |
| userId | Long | 是 | 发表人 ID |
| userName | String | 是 | 发表人姓名 |
| userAvatar | String | 否 | 发表人头像 URL |
| content | String | 是 | 备注文本内容 |
| attachment | AttachmentVO | 否 | 备注附件 |
| mentions | List\<UserBriefVO\> | 是 | @提及的用户列表 |
| createdAt | String | 是 | 发表时间 |

**TaskLogRespVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| logId | Long | 是 | 日志 ID |
| actionType | String | 是 | 操作类型（CREATE / APPROVE / REJECT / STATUS_CHANGE / PROGRESS_UPDATE / TRANSFER / COMMENT 等） |
| userId | Long | 是 | 操作人 ID |
| userName | String | 是 | 操作人姓名 |
| changeDetail | String | 是 | 变更内容描述 |
| createdAt | String | 是 | 操作时间 |

**行为**:
1. 校验用户对任务的查看权限。
2. 查询任务基本信息。
3. 并行查询子任务、依赖关系、耗时记录、备注、操作日志。
4. 实时计算逾期标记和阻塞标记。
5. 组装完整详情返回。

**后置条件**: 无副作用，仅读取数据。

**异常与边界**:
- [任务不存在] → 返回 `ResultInfo(code=40401, message="任务不存在")`
- [用户无查看权限] → 返回 `ResultInfo(code=40304, message="无权查看该任务")`

**幂等性**: 是 — 查询操作不产生副作用。

**示例**:

```json
// Request
GET /v1/task/tasks/detail?taskId=30001

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": 30001,
    "taskName": "完成用户登录模块开发",
    "description": "<p>包含密码登录和验证码登录两种方式的前后端开发</p>",
    "projectId": 1001,
    "projectName": "统一任务管理平台",
    "creatorId": 1001,
    "creatorName": "李四",
    "assignees": [
      { "userId": 2001, "name": "张三", "avatar": "https://cdn.example.com/avatar/2001.jpg" },
      { "userId": 2002, "name": "王五", "avatar": "https://cdn.example.com/avatar/2002.jpg" }
    ],
    "collaborators": [
      { "userId": 2003, "name": "赵六", "avatar": null }
    ],
    "startTime": "2026-06-20T09:00:00",
    "endTime": "2026-07-05T18:00:00",
    "estimatedHours": 40.0,
    "actualTotalHours": 18.5,
    "priority": "HIGH",
    "status": "IN_PROGRESS",
    "progress": 60,
    "labels": ["开发", "后端", "前端"],
    "attachment": {
      "attachmentId": 50001,
      "fileName": "需求文档.pdf",
      "fileSize": 2048576,
      "downloadUrl": "https://cdn.example.com/files/50001"
    },
    "isOverdue": false,
    "isBlocked": false,
    "subtasks": [
      {
        "taskId": 30010,
        "taskName": "密码登录前端",
        "assignees": [{ "userId": 2001, "name": "张三", "avatar": "..." }],
        "status": "COMPLETED",
        "progress": 100,
        "startTime": "2026-06-20T09:00:00",
        "endTime": "2026-06-25T18:00:00",
        "estimatedHours": 10.0,
        "actualTotalHours": 12.0
      }
    ],
    "dependencies": [],
    "timeLogs": [
      {
        "logId": 80001,
        "userId": 2001,
        "userName": "张三",
        "hours": 3.0,
        "cumulativeHours": 18.5,
        "progressAt": 60,
        "recordedAt": "2026-06-25T17:30:00"
      }
    ],
    "comments": [
      {
        "commentId": 90001,
        "userId": 2001,
        "userName": "张三",
        "userAvatar": "https://cdn.example.com/avatar/2001.jpg",
        "content": "前端页面已完成，@赵六 请开始联调",
        "attachment": null,
        "mentions": [{ "userId": 2003, "name": "赵六", "avatar": null }],
        "createdAt": "2026-06-25T17:35:00"
      }
    ],
    "logs": [
      {
        "logId": 70001,
        "actionType": "PROGRESS_UPDATE",
        "userId": 2001,
        "userName": "张三",
        "changeDetail": "进度从 50% 更新为 60%，本次耗时 3.0 小时",
        "createdAt": "2026-06-25T17:30:00"
      }
    ],
    "createdAt": "2026-06-17T14:30:00",
    "updatedAt": "2026-06-25T17:35:00"
  }
}
```

---

### 5.5 创建子任务

**原型**: `\prototype\task-orchestration` — 任务详情页 / 子任务区域 / 创建子任务弹窗

**接口**: `POST /v1/task/subtasks/create` → `CreateSubtaskReqVO → ResultInfo<CreateSubtaskRespVO>`

**前置条件**:
- 用户已登录且为项目成员
- 父任务存在且未被取消或完成
- 父任务本身不是子任务（即父任务无 parentTaskId），子任务最多 2 层嵌套（任务 → 子任务），子任务下不可再创建子任务

**输入** (CreateSubtaskReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| parentTaskId | Long | 是 | 父任务 ID |
| taskName | String | 是 | 子任务名称，最长 100 字符 |
| description | String | 否 | 子任务描述，最长 2000 字符 |
| assigneeIds | List\<Long\> | 是 | 负责人 ID 列表，至少 1 人 |
| collaboratorIds | List\<Long\> | 否 | 协作人 ID 列表 |
| startTime | String | 是 | 开始时间，ISO 8601 |
| endTime | String | 是 | 截止时间，ISO 8601，必须晚于开始时间 |
| estimatedHours | Double | 否 | 预估工时（小时），0.5 的倍数 |
| priority | String | 是 | 优先级枚举：URGENT / HIGH / MEDIUM / LOW |
| labels | List\<String\> | 否 | 标签列表 |

**输出** (CreateSubtaskRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 新创建的子任务 ID |
| parentTaskId | Long | 是 | 父任务 ID |
| status | String | 是 | 子任务状态，创建规则同主任务（PM/LEADER 创建 → PENDING，MEMBER 创建 → PENDING_APPROVAL） |
| createdAt | String | 是 | 创建时间 |

**行为**:
1. 校验父任务存在且用户有操作权限。
2. 校验父任务不是子任务（parentTaskId 为 null），否则拒绝——子任务下不可再创建子任务，最多 2 层嵌套。
3. 创建子任务记录，parentTaskId 指向父任务。
4. 子任务拥有独立的状态、负责人、时间、进度，不继承父任务属性。
5. 写入 TaskAssignee、TaskCollaborator（如有）。
6. 写入 TaskLog（操作日志：创建子任务，记录在父任务和子任务的日志中）。
7. 通知负责人（站内 + 邮件）。
8. 若创建人为 MEMBER，通知项目经理审批。

**后置条件**:
- 写入 task 表（parentTaskId 指向父任务）、task_assignee 表、task_log 表。
- 通知相关人员。

**异常与边界**:
- [父任务本身是子任务（已有 parentTaskId）] → 返回 `ResultInfo(code=40020, message="子任务下不可再创建子任务，最多支持2层嵌套")`
- [父任务已完成或已取消] → 返回 `ResultInfo(code=40021, message="父任务已结束，无法创建子任务")`
- [父任务不存在] → 返回 `ResultInfo(code=40401, message="父任务不存在")`
- [负责人非项目成员] → 返回 `ResultInfo(code=40007, message="任务负责人必须是项目成员")`

**幂等性**: 否 — 每次调用创建新的子任务记录。

**示例**:

```json
// Request
{
  "parentTaskId": 30001,
  "taskName": "密码登录前端页面开发",
  "description": "实现密码登录表单、验证码切换、错误提示等前端交互",
  "assigneeIds": [2001],
  "collaboratorIds": [],
  "startTime": "2026-06-20T09:00:00",
  "endTime": "2026-06-25T18:00:00",
  "estimatedHours": 10.0,
  "priority": "HIGH",
  "labels": ["前端"]
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": 30010,
    "parentTaskId": 30001,
    "status": "PENDING",
    "createdAt": "2026-06-17T15:00:00"
  }
}
```

---

### 5.6 更新进度

**原型**: `\prototype\task-orchestration` — 任务详情页 / 更新进度弹窗

**接口**: `POST /v1/task/tasks/updateProgress` → `UpdateProgressReqVO → ResultInfo<UpdateProgressRespVO>`

**前置条件**:
- 用户已登录且为该任务的负责人或项目经理
- 任务状态为 IN_PROGRESS（进行中）
- 任务所属项目状态为 IN_PROGRESS（进行中），项目暂停时任务被冻结不可更新

**输入** (UpdateProgressReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| progress | Integer | 是 | 进度百分比，范围 0-100，步长 5（即 0, 5, 10, ..., 95, 100） |
| hoursSpent | Double | 是 | 本次耗时（小时），支持 0.5 的倍数，最小 0.5，最大 24 |
| remark | String | 否 | 本次进度更新备注，最长 500 字符 |

**输出** (UpdateProgressRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| progress | Integer | 是 | 更新后的进度值 |
| hoursSpent | Double | 是 | 本次耗时 |
| actualTotalHours | Double | 是 | 更新后的累计实际耗时 |
| estimatedHours | Double | 否 | 预估工时（用于前端对比展示） |
| promptReview | Boolean | 是 | 是否提示提交验收（progress=100 时为 true） |

**行为**:
1. 校验用户为任务负责人或项目经理。
2. 校验任务状态为 IN_PROGRESS。
3. 校验所属项目状态为 IN_PROGRESS（项目暂停时任务冻结，不可更新）。
4. 校验进度值：0-100 范围且为 5 的倍数。
5. 校验本次耗时：0.5-24 小时范围且为 0.5 的倍数。
6. 更新任务的 progress 字段。
7. 将 hoursSpent 累加到任务的 actualTotalHours（累计实际耗时）字段。
8. 写入 TaskTimeLog 表：记录本次操作人、本次耗时、更新后的累计耗时、关联进度值、记录时间。
9. 写入 TaskLog（操作日志：进度更新，包含原进度 → 新进度、本次耗时）。
10. 若累计耗时超过预估工时的 200%，在响应中标记警告信息（前端高亮提示）。
11. 若 progress = 100，设置 promptReview = true，提示用户"是否提交完成验收"。
12. 向项目经理和协作人发送进度更新通知（站内）。

**流程**:

```mermaid
flowchart TD
    A[负责人点击更新进度] --> B{校验任务状态}
    B -->|非进行中| B1[返回错误: 任务当前状态不允许更新进度]
    B -->|进行中| C{校验项目状态}
    C -->|项目已暂停| C1[返回错误: 任务已暂停, 请先恢复后再更新进度]
    C -->|进行中| D{校验进度值}
    D -->|非0-100或非5倍数| D1[返回错误: 进度值必须为0-100之间5的倍数]
    D -->|合法| E{校验本次耗时}
    E -->|不在0.5-24范围或非0.5倍数| E1[返回错误: 单次耗时必须为0.5-24小时之间的0.5倍数]
    E -->|合法| F[更新任务进度字段]
    F --> G[累加累计实际耗时]
    G --> H[写入 TaskTimeLog]
    H --> I[写入 TaskLog 操作日志]
    I --> J{累计耗时 > 预估200%?}
    J -->|是| K[标记警告: 累计耗时远超预估]
    J -->|否| L{进度 = 100%?}
    K --> L
    L -->|是| M[promptReview = true, 提示提交验收]
    L -->|否| N[通知项目经理和协作人]
    M --> N
    N --> O[返回更新结果]
```

**后置条件**:
- 更新 task 表 progress 和 actual_total_hours 字段。
- 写入 task_time_log 表。
- 写入 task_log 表。
- 写入 notification 表通知项目经理和协作人。

**异常与边界**:
- [未填写本次耗时] → 返回 `ResultInfo(code=40030, message="请填写本次花费的时间（小时）")`
- [本次耗时超出范围或非 0.5 倍数] → 返回 `ResultInfo(code=40031, message="单次耗时必须为0.5-24小时之间的0.5倍数")`
- [进度值非 5 的倍数] → 返回 `ResultInfo(code=40032, message="进度值必须为5的倍数")`
- [任务处于已暂停状态] → 返回 `ResultInfo(code=40033, message="任务已暂停，请先恢复后再更新进度")`
- [项目处于已暂停状态] → 返回 `ResultInfo(code=40034, message="项目已暂停，任务被冻结，不可更新进度")`
- [用户非任务负责人且非项目经理] → 返回 `ResultInfo(code=40305, message="仅任务负责人或项目经理可更新进度")`
- [累计耗时远超预估（超过 200%）] → 允许保存，响应中附带 warning 字段：`"warning": "累计耗时已超过预估工时的 250%，请确认是否填写正确"`
- [任务已完成或已取消] → 返回 `ResultInfo(code=40035, message="任务已结束，无法更新进度")`

**幂等性**: 否 — 每次调用都会累加本次耗时并创建新的耗时记录。

**示例**:

```json
// Request
{
  "taskId": 30001,
  "progress": 65,
  "hoursSpent": 2.5,
  "remark": "完成了验证码登录的后端接口开发"
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": 30001,
    "progress": 65,
    "hoursSpent": 2.5,
    "actualTotalHours": 21.0,
    "estimatedHours": 40.0,
    "promptReview": false
  }
}

// Request — 进度到 100%
{
  "taskId": 30001,
  "progress": 100,
  "hoursSpent": 4.0,
  "remark": "所有功能开发和联调完成"
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": 30001,
    "progress": 100,
    "hoursSpent": 4.0,
    "actualTotalHours": 42.0,
    "estimatedHours": 40.0,
    "promptReview": true
  }
}
```

---

### 5.7 添加备注

**原型**: `\prototype\task-orchestration` — 任务详情页 / 备注区域

**接口**: `POST /v1/task/tasks/addComment` → `AddCommentReqVO → ResultInfo<AddCommentRespVO>`

**前置条件**:
- 用户已登录且为项目成员
- 任务存在且状态不为已取消或已完成（已完成状态允许项目经理添加验收备注）

**输入** (AddCommentReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| content | String | 是 | 备注文本内容，最长 1000 字符 |
| attachmentId | Long | 否 | 附件文件 ID（先通过文件上传接口获取），单个文件 ≤ 10MB |
| mentionIds | List\<Long\> | 否 | @提及的项目内成员 ID 列表 |

**输出** (AddCommentRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| commentId | Long | 是 | 备注 ID |
| createdAt | String | 是 | 发表时间 |

**行为**:
1. 校验用户为项目成员且任务存在。
2. 校验内容非空且不超过 1000 字符。
3. 校验附件大小不超过 10MB。
4. 校验 @提及的用户均为项目内成员。
5. 写入 TaskComment 表，自动附带时间戳和操作人信息。
6. 写入 TaskLog（操作日志：添加备注）。
7. 向被 @ 提及的用户发送通知（站内通知，不发邮件）。
8. 备注对所有项目成员可见。

**后置条件**:
- 写入 task_comment 表。
- 写入 task_log 表。
- 通知被 @ 提及的用户。

**异常与边界**:
- [内容为空] → 返回 `ResultInfo(code=40040, message="备注内容不能为空")`
- [内容超过 1000 字符] → 返回 `ResultInfo(code=40041, message="备注内容不能超过1000字符")`
- [附件超过 10MB] → 返回 `ResultInfo(code=40042, message="附件大小不能超过10MB")`
- [@提及的用户不在项目中] → 返回 `ResultInfo(code=40043, message="@提及的用户必须是项目成员")`
- [任务不存在] → 返回 `ResultInfo(code=40401, message="任务不存在")`

**幂等性**: 否 — 每次调用创建新的备注记录。

**示例**:

```json
// Request
{
  "taskId": 30001,
  "content": "前端页面已完成，@赵六 请开始联调测试",
  "attachmentId": null,
  "mentionIds": [2003]
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "commentId": 90002,
    "createdAt": "2026-06-25T17:35:00"
  }
}
```

---

### 5.8 转派任务

**原型**: `\prototype\task-orchestration` — 任务详情页 / 转派操作弹窗

**接口**: `POST /v1/task/tasks/transfer` → `TransferTaskReqVO → ResultInfo<TransferTaskRespVO>`

**前置条件**:
- 用户已登录且为该任务的当前负责人
- 任务状态为 PENDING、IN_PROGRESS 或 PAUSED（已完成/已取消/待验收不可转派）
- 新负责人为该项目的成员

**输入** (TransferTaskReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| newAssigneeId | Long | 是 | 新负责人 ID，必须为项目成员 |
| reason | String | 是 | 转派原因，最长 500 字符 |

**输出** (TransferTaskRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| previousAssigneeId | Long | 是 | 原负责人 ID |
| newAssigneeId | Long | 是 | 新负责人 ID |
| transferredAt | String | 是 | 转派时间 |

**行为**:
1. 校验操作人为任务当前负责人。
2. 校验任务状态允许转派。
3. 校验新负责人为项目成员。
4. 将原负责人从 TaskAssignee 表中移除，加入 TaskCollaborator 表（原负责人变为协作人）。
5. 将新负责人写入 TaskAssignee 表。
6. 写入 TaskLog（操作日志：转派任务，记录原负责人、新负责人、转派原因）。
7. 向新负责人发送任务指派通知（站内 + 邮件）。
8. 向原负责人发送任务转派通知（站内 + 邮件）。

**后置条件**:
- 更新 task_assignee 表和 task_collaborator 表。
- 写入 task_log 表。
- 通知新旧负责人。

**异常与边界**:
- [操作人非当前负责人] → 返回 `ResultInfo(code=40306, message="仅任务当前负责人可执行转派")`
- [任务状态不允许转派（已完成/已取消/待验收）] → 返回 `ResultInfo(code=40050, message="当前任务状态不允许转派")`
- [新负责人非项目成员] → 返回 `ResultInfo(code=40007, message="新负责人必须是项目成员")`
- [新负责人与当前负责人相同] → 返回 `ResultInfo(code=40051, message="新负责人不能与当前负责人相同")`
- [未填写转派原因] → 返回 `ResultInfo(code=40052, message="请填写转派原因")`

**幂等性**: 否 — 每次调用产生新的转派记录和通知。

**示例**:

```json
// Request
{
  "taskId": 30001,
  "newAssigneeId": 2004,
  "reason": "因个人请假两周，转交给陈七负责"
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": 30001,
    "previousAssigneeId": 2001,
    "newAssigneeId": 2004,
    "transferredAt": "2026-06-26T09:00:00"
  }
}
```

---

### 5.9 提交验收

**原型**: `\prototype\task-orchestration` — 任务详情页 / 提交验收确认框

**接口**: `POST /v1/task/tasks/submitReview` → `SubmitReviewReqVO → ResultInfo<SubmitReviewRespVO>`

**前置条件**:
- 用户已登录且为该任务的负责人
- 任务状态为 IN_PROGRESS
- 任务进度已更新为 100%

**输入** (SubmitReviewReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |

**输出** (SubmitReviewRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| status | String | 是 | 任务状态：PENDING_REVIEW |
| submittedAt | String | 是 | 提交时间 |

**行为**:
1. 校验用户为任务负责人。
2. 校验任务状态为 IN_PROGRESS。
3. 校验任务进度为 100%。
4. 将任务状态更新为 PENDING_REVIEW（待验收）。
5. 锁定累计实际耗时（actualTotalHours），此后不可再修改。
6. 写入 TaskLog（操作日志：提交验收）。
7. 向该项目的任一项目经理发送验收通知（站内 + 邮件），通知中包含任务名称、负责人、预估工时、累计实际耗时。
8. 记录提交验收时间，用于后续 48 小时超时催办计算。

**后置条件**:
- 更新 task 表 status 为 PENDING_REVIEW，锁定 actual_total_hours。
- 写入 task_log 表。
- 写入 notification 表通知项目经理。

**异常与边界**:
- [任务进度非 100%] → 返回 `ResultInfo(code=40060, message="任务进度必须为100%才能提交验收")`
- [任务状态非 IN_PROGRESS] → 返回 `ResultInfo(code=40061, message="任务当前状态不允许提交验收")`
- [用户非任务负责人] → 返回 `ResultInfo(code=40305, message="仅任务负责人可提交验收")`

**幂等性**: 是 — 若任务已处于 PENDING_REVIEW 状态，重复调用直接返回当前状态，不产生副作用。

**示例**:

```json
// Request
{
  "taskId": 30001
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": 30001,
    "status": "PENDING_REVIEW",
    "submittedAt": "2026-07-04T16:00:00"
  }
}
```

---

### 5.10 验收任务

**原型**: `\prototype\task-orchestration` — 任务详情页 / 验收面板（含工时对比卡片）

**接口**: `POST /v1/task/tasks/review` → `ReviewTaskReqVO → ResultInfo<ReviewTaskRespVO>`

**前置条件**:
- 用户已登录且为该项目的 PM
- 任务状态为 PENDING_REVIEW

**输入** (ReviewTaskReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| action | String | 是 | 验收动作：PASS（通过）/ REJECT（驳回） |
| rejectReason | String | 条件必填 | 驳回原因，action=REJECT 时必填，最长 500 字符 |
| actualEndTime | String | 否 | 实际完成时间，ISO 8601，默认当前时间，仅 action=PASS 时有效 |

**输出** (ReviewTaskRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| status | String | 是 | 验收后状态：COMPLETED（通过）/ IN_PROGRESS（驳回） |
| actualEndTime | String | 条件返回 | 实际完成时间，仅通过时返回 |
| workHourComparison | WorkHourComparisonVO | 条件返回 | 工时对比数据，仅通过时返回 |

**WorkHourComparisonVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| estimatedHours | Double | 是 | 预估工时（小时） |
| actualTotalHours | Double | 是 | 累计实际耗时（小时） |
| deviationRate | Double | 是 | 耗时偏差率（%），计算方式：(actualTotalHours - estimatedHours) / estimatedHours * 100 |
| plannedEndTime | String | 是 | 计划截止时间 |
| actualEndTime | String | 是 | 实际完成时间 |
| isOnTime | Boolean | 是 | 是否按时完成 |

**行为**:
1. 校验用户为项目 PM。
2. 校验任务状态为 PENDING_REVIEW。
3. 若 action=PASS：
   a. 记录实际完成时间（actualEndTime，默认当前时间，PM 可手动修改）。
   b. 任务状态更新为 COMPLETED。
   c. 累计实际耗时（actualTotalHours）保持锁定，不可再修改。
   d. 系统自动归档复盘数据：预估工时 vs 累计实际耗时、计划截止时间 vs 实际完成时间。
   e. 计算工时对比数据（WorkHourComparisonVO）返回给前端展示。
   f. 向任务负责人发送验收通过通知（站内 + 邮件）。
   g. 向上级经理发送任务完成通知（站内）。
4. 若 action=REJECT：
   a. 校验 rejectReason 非空。
   b. 任务状态退回 IN_PROGRESS（进行中），负责人可继续更新进度和耗时后重新提交。
   c. 解锁累计实际耗时，允许继续累加。
   d. 向任务负责人发送验收驳回通知（站内 + 邮件），附驳回原因。
5. 写入 TaskLog（操作日志：验收通过/驳回）。

**流程**:

```mermaid
flowchart TD
    A[项目经理打开验收面板] --> B[展示工时对比卡片]
    B --> C{项目经理决策}
    C -->|通过 PASS| D[记录实际完成时间]
    D --> E[状态 → COMPLETED]
    E --> F[锁定累计实际耗时]
    F --> G[归档复盘数据]
    G --> H[通知任务负责人: 验收通过]
    H --> I[通知上级经理: 任务完成]
    C -->|驳回 REJECT| J{校验驳回原因}
    J -->|为空| J1[返回错误: 必须填写驳回原因]
    J -->|非空| K[状态 → IN_PROGRESS]
    K --> L[解锁累计实际耗时]
    L --> M[通知任务负责人: 验收驳回]
```

**后置条件**:
- 通过时：更新 task 表 status 为 COMPLETED，记录 actual_end_time，锁定 actual_total_hours。写入 task_log 表。通知任务负责人和上级经理。
- 驳回时：更新 task 表 status 为 IN_PROGRESS，解锁 actual_total_hours。写入 task_log 表。通知任务负责人。

**异常与边界**:
- [用户非项目 PM] → 返回 `ResultInfo(code=40303, message="仅项目经理可执行验收操作")`
- [任务状态非 PENDING_REVIEW] → 返回 `ResultInfo(code=40070, message="任务当前状态不允许验收操作")`
- [action=REJECT 且 rejectReason 为空] → 返回 `ResultInfo(code=40071, message="驳回时必须填写驳回原因")`
- [action=PASS 且 actualEndTime 早于 startTime] → 返回 `ResultInfo(code=40072, message="实际完成时间不能早于任务开始时间")`

**验收超时规则**（系统后台定时任务，非本接口）:
- 任务进入 PENDING_REVIEW 后 48 小时内未被验收，系统自动发送催办通知给项目经理（站内 + 邮件）。
- 催办通知每 24 小时重复一次，直到验收完成。

**幂等性**: 是 — 对同一任务重复调用，若任务已非 PENDING_REVIEW 状态则返回当前状态，不产生副作用。

**示例**:

```json
// Request — 通过
{
  "taskId": 30001,
  "action": "PASS",
  "rejectReason": null,
  "actualEndTime": "2026-07-05T10:00:00"
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": 30001,
    "status": "COMPLETED",
    "actualEndTime": "2026-07-05T10:00:00",
    "workHourComparison": {
      "estimatedHours": 40.0,
      "actualTotalHours": 42.0,
      "deviationRate": 5.0,
      "plannedEndTime": "2026-07-05T18:00:00",
      "actualEndTime": "2026-07-05T10:00:00",
      "isOnTime": true
    }
  }
}

// Request — 驳回
{
  "taskId": 30001,
  "action": "REJECT",
  "rejectReason": "联调测试发现验证码发送接口偶发超时，请修复后重新提交"
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": 30001,
    "status": "IN_PROGRESS",
    "actualEndTime": null,
    "workHourComparison": null
  }
}
```

---

### 5.11 管理任务依赖

**原型**: `\prototype\task-orchestration` — 任务详情页 / 依赖关系区域 / 依赖管理弹窗

**接口**: `POST /v1/task/dependencies/manage` → `ManageDependencyReqVO → ResultInfo<ManageDependencyRespVO>`

**前置条件**:
- 用户已登录且为该项目的 PM 或任务负责人
- 涉及的任务（前置任务和后续任务）均存在于同一项目中

**输入** (ManageDependencyReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | String | 是 | 操作类型：ADD（添加）/ UPDATE（修改）/ REMOVE（移除） |
| dependencyId | Long | 条件必填 | 依赖记录 ID，UPDATE 和 REMOVE 时必填 |
| predecessorTaskId | Long | 条件必填 | 前置任务 ID，ADD 时必填 |
| successorTaskId | Long | 条件必填 | 后续任务 ID，ADD 时必填 |
| dependencyType | String | 条件必填 | 依赖类型：FS / FF / SS / SF，ADD 和 UPDATE 时必填 |

**输出** (ManageDependencyRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| dependencyId | Long | 是 | 依赖记录 ID（ADD 时新建，UPDATE/REMOVE 时返回原 ID） |
| action | String | 是 | 执行的操作类型 |
| blockedTasks | List\<BlockedTaskVO\> | 是 | 操作后受影响的任务列表（标记阻塞状态变更） |

**BlockedTaskVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| taskName | String | 是 | 任务名称 |
| isBlocked | Boolean | 是 | 是否被阻塞 |

**行为**:
1. 校验用户对相关任务的操作权限。
2. 若 action=ADD：
   a. 校验前置任务和后续任务均在同一项目中且存在。
   b. 校验不重复创建相同的依赖关系（相同 predecessorTaskId + successorTaskId + dependencyType）。
   c. 执行循环依赖检测：将新依赖边加入依赖图后，通过 DFS 检测是否存在环。
   d. 写入 TaskDependency 表。
   e. 根据依赖类型和前置任务状态，计算后续任务是否应标记为"被阻塞"。
3. 若 action=UPDATE：
   a. 校验依赖记录存在。
   b. 更新依赖类型。
   c. 重新执行循环依赖检测。
   d. 重新计算阻塞状态。
4. 若 action=REMOVE：
   a. 校验依赖记录存在。
   b. 删除 TaskDependency 记录。
   c. 重新计算后续任务的阻塞状态——若该任务无其他未满足的依赖，则解除"被阻塞"标记。
5. 写入 TaskLog（操作日志：管理依赖）。

**依赖类型说明**:

| 依赖类型 | 缩写 | 含义 | 阻塞条件 |
|----------|------|------|----------|
| 完成-开始 | FS | 前置任务完成后，后续任务才能开始 | 前置任务状态非 COMPLETED |
| 完成-完成 | FF | 前置任务完成后，后续任务才能完成 | 前置任务状态非 COMPLETED |
| 开始-开始 | SS | 前置任务开始后，后续任务才能开始 | 前置任务状态为 PENDING 或 PENDING_APPROVAL |
| 开始-完成 | SF | 前置任务开始后，后续任务才能完成 | 前置任务状态为 PENDING 或 PENDING_APPROVAL |

**后置条件**:
- ADD：写入 task_dependency 表，可能更新后续任务的阻塞标记。
- UPDATE：更新 task_dependency 表，可能变更阻塞标记。
- REMOVE：删除 task_dependency 记录，可能解除阻塞标记。
- 写入 task_log 表。

**异常与边界**:
- [检测到循环依赖] → 返回 `ResultInfo(code=40005, message="检测到循环依赖，无法添加该依赖关系")`
- [前置任务和后续任务不在同一项目] → 返回 `ResultInfo(code=40080, message="依赖关系仅限同一项目内的任务")`
- [重复添加相同依赖] → 返回 `ResultInfo(code=40081, message="该依赖关系已存在")`
- [前置任务或后续任务不存在] → 返回 `ResultInfo(code=40401, message="任务不存在")`
- [依赖记录不存在（UPDATE/REMOVE）] → 返回 `ResultInfo(code=40402, message="依赖记录不存在")`
- [前置任务和后续任务为同一任务] → 返回 `ResultInfo(code=40082, message="任务不能依赖自身")`

**幂等性**: ADD 操作否（每次创建新记录，但有重复检测保护）；UPDATE/REMOVE 是（对同一记录的重复操作返回相同结果）。

**示例**:

```json
// Request — 添加 FS 依赖
{
  "action": "ADD",
  "dependencyId": null,
  "predecessorTaskId": 30005,
  "successorTaskId": 30001,
  "dependencyType": "FS"
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "dependencyId": 60001,
    "action": "ADD",
    "blockedTasks": [
      { "taskId": 30001, "taskName": "完成用户登录模块开发", "isBlocked": true }
    ]
  }
}
```

---

### 5.12 编辑任务

**原型**: `\prototype\task-orchestration` — 任务详情页 / 编辑任务弹窗

**接口**: `PUT /v1/task/tasks/update` → `UpdateTaskReqVO → ResultInfo<UpdateTaskRespVO>`

**前置条件**:
- 用户已登录且为该任务的负责人或该项目的 PM
- 任务状态不为 COMPLETED 或 CANCELLED（已完成和已取消的任务不可编辑）

**输入** (UpdateTaskReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| taskName | String | 否 | 任务名称，最长 100 字符 |
| description | String | 否 | 任务描述，最长 2000 字符 |
| assigneeIds | List\<Long\> | 否 | 负责人 ID 列表 |
| collaboratorIds | List\<Long\> | 否 | 协作人 ID 列表 |
| startTime | String | 否 | 开始时间 |
| endTime | String | 否 | 截止时间 |
| estimatedHours | Double | 否 | 预估工时 |
| priority | String | 否 | 优先级 |
| labels | List\<String\> | 否 | 标签列表 |
| attachmentId | Long | 否 | 附件 ID |

**输出** (UpdateTaskRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| updatedAt | String | 是 | 更新时间 |

**行为**:
1. 校验用户具有编辑权限（任务负责人或项目 PM）。
2. 校验任务状态允许编辑（非 COMPLETED、非 CANCELLED）。
3. 按提交的字段逐项更新，未提交的字段保持不变。
4. 若变更负责人，校验新负责人为项目成员。
5. 若变更截止时间，校验新截止时间晚于开始时间。
6. 写入 TaskLog（操作日志：编辑任务，记录变更前后值）。
7. 若涉及负责人变更，通知新旧负责人。
8. 若涉及协作人变更，通知新旧协作人。

**后置条件**:
- 更新 task 表相关字段。
- 可能更新 task_assignee 表和 task_collaborator 表。
- 写入 task_log 表。
- 通知相关人员变更。

**异常与边界**:
- [任务已完成或已取消] → 返回 `ResultInfo(code=40090, message="已完成或已取消的任务不可编辑")`
- [用户无编辑权限] → 返回 `ResultInfo(code=40307, message="仅任务负责人或项目经理可编辑任务")`
- [新负责人非项目成员] → 返回 `ResultInfo(code=40007, message="任务负责人必须是项目成员")`
- [新截止时间早于开始时间] → 返回 `ResultInfo(code=40002, message="截止时间必须晚于开始时间")`
- [任务不存在] → 返回 `ResultInfo(code=40401, message="任务不存在")`

**幂等性**: 是 — 相同参数的重复调用产生相同结果（不重复写入日志，通过比较变更前后值判断是否需要记录）。

**示例**:

```json
// Request
{
  "taskId": 30001,
  "taskName": null,
  "description": null,
  "assigneeIds": null,
  "collaboratorIds": null,
  "startTime": null,
  "endTime": "2026-07-10T18:00:00",
  "estimatedHours": null,
  "priority": "URGENT",
  "labels": null,
  "attachmentId": null
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": 30001,
    "updatedAt": "2026-06-28T10:00:00"
  }
}
```

---

### 5.13 删除任务

**原型**: `\prototype\task-orchestration` — 任务列表页 / 删除确认弹窗

**接口**: `DELETE /v1/task/tasks/delete` → `ResultInfo<Void>`

**前置条件**:
- 用户已登录且为该项目的 PM
- 任务状态为 PENDING（待处理），其他状态的任务只能取消不能删除
- 任务无子任务或子任务均已删除

**输入** (Query Parameters)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |

**输出**: `ResultInfo<Void>` — code=0 表示成功，无 data 返回。

**行为**:
1. 校验用户为项目 PM。
2. 校验任务状态为 PENDING。
3. 校验任务无子任务（若有子任务，需先删除子任务）。
4. 删除 TaskDependency 相关记录（该任务的所有依赖和被依赖关系）。
5. 删除 TaskAssignee 记录。
6. 删除 TaskCollaborator 记录。
7. 删除 TaskComment 记录。
8. 删除 TaskTimeLog 记录。
9. 删除 Task 记录。
10. 写入 TaskLog（操作日志：删除任务，记录在系统级日志中，非任务关联日志）。
11. 二次确认：前端弹出确认框"确认删除该任务？删除后不可恢复。"

**后置条件**:
- 物理删除 task 表记录及其关联的 assignee、collaborator、dependency、comment、timeLog 记录。
- 写入系统级操作日志。

**异常与边界**:
- [用户非项目 PM] → 返回 `ResultInfo(code=40308, message="仅项目经理可删除任务")`
- [任务状态非 PENDING] → 返回 `ResultInfo(code=40091, message="仅待处理状态的任务可删除，其他状态请先取消")`
- [任务存在子任务] → 返回 `ResultInfo(code=40092, message="该任务下存在子任务，请先删除子任务")`
- [任务不存在] → 返回 `ResultInfo(code=40401, message="任务不存在")`

**幂等性**: 是 — 任务已删除时再次调用返回 40401，不产生额外副作用。

**示例**:

```json
// Request
DELETE /v1/task/tasks/delete?taskId=30015

// Response
{
  "code": 0,
  "message": "success",
  "data": null
}
```

---

### 5.14 获取任务耗时记录

**原型**: `\prototype\task-orchestration` — 任务详情页 / 耗时记录 Tab

**接口**: `GET /v1/task/tasks/timeLogs` → `ResultInfo<PageResult<TimeLogRespVO>>`

**前置条件**:
- 用户已登录且对该任务具有查看权限

**输入** (Query Parameters)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| pageNum | Integer | 否 | 页码，默认 1 |
| pageSize | Integer | 否 | 每页条数，默认 20，最大 100 |

**输出** (PageResult\<TimeLogRespVO\>)

TimeLogRespVO 结构同 5.4 中定义：

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| logId | Long | 是 | 耗时记录 ID |
| userId | Long | 是 | 操作人 ID |
| userName | String | 是 | 操作人姓名 |
| userAvatar | String | 否 | 操作人头像 URL |
| hours | Double | 是 | 本次耗时（小时） |
| cumulativeHours | Double | 是 | 累计耗时（小时），截至本次记录 |
| progressAt | Integer | 是 | 记录时的进度值 |
| remark | String | 否 | 关联的进度更新备注 |
| recordedAt | String | 是 | 记录时间 |

**行为**:
1. 校验用户对任务的查看权限。
2. 按时间倒序查询耗时记录。
3. 返回分页结果。

**后置条件**: 无副作用，仅读取数据。

**异常与边界**:
- [任务不存在] → 返回 `ResultInfo(code=40401, message="任务不存在")`
- [用户无查看权限] → 返回 `ResultInfo(code=40304, message="无权查看该任务")`
- [无耗时记录] → 返回空列表，total=0

**幂等性**: 是 — 查询操作不产生副作用。

**示例**:

```json
// Request
GET /v1/task/tasks/timeLogs?taskId=30001&pageNum=1&pageSize=20

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "pageNum": 1,
    "pageSize": 20,
    "total": 8,
    "list": [
      {
        "logId": 80008,
        "userId": 2001,
        "userName": "张三",
        "userAvatar": "https://cdn.example.com/avatar/2001.jpg",
        "hours": 4.0,
        "cumulativeHours": 42.0,
        "progressAt": 100,
        "remark": "所有功能开发和联调完成",
        "recordedAt": "2026-07-04T15:30:00"
      },
      {
        "logId": 80007,
        "userId": 2001,
        "userName": "张三",
        "userAvatar": "https://cdn.example.com/avatar/2001.jpg",
        "hours": 2.5,
        "cumulativeHours": 38.0,
        "progressAt": 95,
        "remark": "完成了验证码登录的后端接口开发",
        "recordedAt": "2026-07-03T17:00:00"
      }
    ]
  }
}
```

---

#### 任务创建流程图

```mermaid
flowchart TD
    A[用户在项目中点击创建任务] --> B[填写任务基本信息]
    B --> C[选填: 设置依赖关系]
    C --> D[提交创建]
    D --> E{系统校验}
    E -->|字段不合法| E1[返回错误提示]
    E -->|循环依赖| E2[返回循环依赖错误]
    E -->|校验通过| F{创建人项目角色}
    F -->|PM / LEADER| G[任务状态 → PENDING 待处理]
    F -->|MEMBER| H[任务状态 → PENDING_APPROVAL 待审批]
    G --> I[写入数据库: Task / Assignee / Collaborator / Dependency]
    H --> I
    I --> J[写入操作日志]
    J --> K{是否需要审批?}
    K -->|是| L[通知项目经理审批 站内+邮件]
    K -->|否| M[跳过审批]
    L --> N[通知任务负责人 站内+邮件]
    M --> N
    N --> O[通知协作人 站内]
    O --> P[创建完成, 返回任务ID]
```

#### 进度更新与验收完整流程图

```mermaid
flowchart TD
    A[负责人打开更新进度面板] --> B[显示当前进度和已累计耗时]
    B --> C[设置新进度值 0-100 步长5]
    C --> D[填写本次耗时 必填 0.5-24h]
    D --> E[选填: 添加备注]
    E --> F{系统校验}
    F -->|未填耗时| F1[阻止保存: 请填写本次花费的时间]
    F -->|耗时超范围| F2[阻止保存: 单次耗时须为0.5-24h的0.5倍数]
    F -->|任务已暂停| F3[阻止保存: 任务已暂停请先恢复]
    F -->|校验通过| G[更新进度字段]
    G --> H[累加本次耗时到累计实际耗时]
    H --> I[写入 TaskTimeLog 记录]
    I --> J{累计耗时 > 预估200%?}
    J -->|是| K[高亮警告提示]
    J -->|否| L{进度 = 100%?}
    K --> L
    L -->|否| M[通知PM和协作人进度更新]
    L -->|是| N[弹出确认框: 是否提交完成验收?]
    N --> O{用户选择}
    O -->|暂不提交| M
    O -->|提交验收| P[状态 → PENDING_REVIEW 待验收]
    P --> Q[锁定累计实际耗时]
    Q --> R[通知项目经理验收 站内+邮件]
    R --> S{48h内验收?}
    S -->|是| T{验收结果}
    S -->|否| U[系统发送催办通知给PM]
    U --> S
    T -->|通过 PASS| V[状态 → COMPLETED 已完成]
    V --> W[记录实际完成时间]
    W --> X[归档复盘数据 预估vs实际]
    X --> Y[通知负责人验收通过]
    Y --> Z[通知上级经理任务完成]
    T -->|驳回 REJECT| AA[状态 → IN_PROGRESS 进行中]
    AA --> AB[解锁累计实际耗时]
    AB --> AC[通知负责人验收驳回+原因]
    AC --> A
```

#### 任务逾期处理流程图

```mermaid
flowchart TD
    A[系统定时任务: 每小时检查] --> B{距截止时间 < 24h?}
    B -->|是| C[发送即将到期提醒]
    C --> D[接收人: 任务负责人 + 项目经理]
    D --> E{通知渠道}
    E --> F[站内通知]
    E --> G[邮件通知]
    B -->|否| H{已超过截止时间?}
    H -->|是| I[标记任务为逾期 OVERDUE 子状态]
    I --> J[发送逾期通知]
    J --> K[接收人: 任务负责人 + 项目经理]
    K --> L{注意: 不通知部门经理}
    L --> M{项目经理处理}
    M -->|调整截止时间| N[更新截止时间]
    N --> O[清除逾期标记]
    M -->|取消任务| P[任务状态 → CANCELLED]
    M -->|继续执行| Q[保持逾期标记, 等待完成]
    H -->|否| R[无需处理]
```

---

### 5.15 分享任务

**原型**: `\prototype\task-orchestration` — 任务详情页 / "分享"按钮

**接口**: `POST /v1/task/tasks/{taskId}/share` → `ShareTaskReqVO → ResultInfo<Boolean>`

**前置条件**:
- 用户已登录
- 用户为任务负责人、协作人或项目经理
- 目标任务存在

**输入** (ShareTaskReqVO)
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| sharedUserIds | List\<Long\> | 是 | 被分享人用户ID列表，至少1人 |

**输出** (Boolean)
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| data | Boolean | 是 | 操作结果，true 表示成功 |

**行为**:
1. 校验操作人是否为任务负责人、协作人或项目经理，非授权人员返回权限错误。
2. 校验被分享人是否有效且处于启用状态。
3. 将被分享人记录到任务分享关系中（不重复添加已存在的分享关系）。
4. 被分享人获得任务详情的只读查看权限，不可编辑或更新进度。
5. 向被分享人发送 TASK_SHARED 通知。
6. 记录操作日志。

**后置条件**: 新增任务分享关系记录；被分享人收到通知；写入操作日志。

**异常与边界**:
- [操作人无权限分享] → 返回 403"您无权分享此任务"
- [被分享人不存在] → 返回"指定的用户不存在"
- [被分享人已停用] → 返回"指定的用户已停用"
- [重复分享] → 静默忽略，返回成功

**幂等性**: 是（重复分享同一用户不产生副作用）

---

### 6. 任务看板

> 提供看板视图和列表视图两种任务可视化方式，帮助团队直观了解任务状态分布和进展。

---

### 6.1 获取看板数据

**原型**: `\prototype\task-orchestration` — 看板视图页面

**接口**: `POST /v1/board/tasks/kanban` → `KanbanReqVO → ResultInfo<KanbanRespVO>`

**前置条件**:
- 用户已登录
- 用户对查询范围具有数据权限

**输入** (KanbanReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 否 | 项目 ID，不传则查询用户参与的所有项目 |
| assigneeId | Long | 否 | 按负责人筛选 |
| priority | String | 否 | 按优先级筛选：URGENT / HIGH / MEDIUM / LOW |
| labels | List\<String\> | 否 | 按标签筛选 |

**输出** (KanbanRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| columns | List\<KanbanColumnVO\> | 是 | 看板列列表，按状态分组 |

**KanbanColumnVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| status | String | 是 | 列对应的状态：PENDING / IN_PROGRESS / PENDING_REVIEW / COMPLETED |
| statusName | String | 是 | 状态中文名称：待处理 / 进行中 / 待验收 / 已完成 |
| taskCount | Integer | 是 | 该列任务数量 |
| cards | List\<KanbanCardVO\> | 是 | 该列下的任务卡片列表 |

**KanbanCardVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| taskName | String | 是 | 任务名称 |
| assignees | List\<UserBriefVO\> | 是 | 负责人列表（含头像） |
| priority | String | 是 | 优先级枚举值 |
| priorityColor | String | 是 | 优先级色标：URGENT=#EF4444, HIGH=#F59E0B, MEDIUM=#3B82F6, LOW=#9CA3AF |
| endTime | String | 是 | 截止时间 |
| progress | Integer | 是 | 进度百分比 |
| subtaskTotal | Integer | 是 | 子任务总数 |
| subtaskCompleted | Integer | 是 | 已完成子任务数 |
| isBlocked | Boolean | 是 | 是否被依赖阻塞 |
| isOverdue | Boolean | 是 | 是否逾期 |
| labels | List\<String\> | 是 | 标签列表 |

**行为**:
1. 根据用户数据权限和筛选条件查询任务。
2. 按状态分组为四列：待处理 | 进行中 | 待验收 | 已完成。
3. 每列内的卡片按优先级（紧急→高→中→低）排序，同优先级按截止时间升序。
4. 实时计算阻塞标记和逾期标记。

**后置条件**: 无副作用，仅读取数据。

**异常与边界**:
- [无匹配数据] → 返回四列空列，taskCount=0，cards=[]
- [用户无任何项目权限] → 返回四列空列

**幂等性**: 是 — 查询操作不产生副作用。

**示例**:

```json
// Request
{
  "projectId": 1001,
  "assigneeId": null,
  "priority": null,
  "labels": null
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "columns": [
      {
        "status": "PENDING",
        "statusName": "待处理",
        "taskCount": 5,
        "cards": [
          {
            "taskId": 30020,
            "taskName": "编写单元测试",
            "assignees": [{ "userId": 2002, "name": "王五", "avatar": "..." }],
            "priority": "MEDIUM",
            "priorityColor": "#3B82F6",
            "endTime": "2026-07-10T18:00:00",
            "progress": 0,
            "subtaskTotal": 0,
            "subtaskCompleted": 0,
            "isBlocked": true,
            "isOverdue": false,
            "labels": ["测试"]
          }
        ]
      },
      {
        "status": "IN_PROGRESS",
        "statusName": "进行中",
        "taskCount": 8,
        "cards": []
      },
      {
        "status": "PENDING_REVIEW",
        "statusName": "待验收",
        "taskCount": 2,
        "cards": []
      },
      {
        "status": "COMPLETED",
        "statusName": "已完成",
        "taskCount": 15,
        "cards": []
      }
    ]
  }
}
```

---

### 6.2 拖拽变更任务状态

**原型**: `\prototype\task-orchestration` — 看板视图页面 / 拖拽交互

**接口**: `POST /v1/board/tasks/dragUpdate` → `DragUpdateReqVO → ResultInfo<DragUpdateRespVO>`

**前置条件**:
- 用户已登录且对目标任务具有操作权限（任务负责人或项目 PM）
- 目标任务的当前状态允许流转到目标状态

**输入** (DragUpdateReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| targetStatus | String | 是 | 目标状态枚举值：PENDING / IN_PROGRESS / PENDING_REVIEW / COMPLETED |

**输出** (DragUpdateRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| previousStatus | String | 是 | 变更前状态 |
| currentStatus | String | 是 | 变更后状态 |
| updatedAt | String | 是 | 更新时间 |

**行为**:
1. 校验用户对任务的操作权限。
2. 校验状态流转合法性，遵循以下规则：

**允许的状态流转矩阵**:

| 当前状态 → 目标状态 | PENDING | IN_PROGRESS | PENDING_REVIEW | COMPLETED |
|---------------------|---------|-------------|----------------|-----------|
| PENDING（待处理） | — | 允许 | 不允许 | 不允许 |
| IN_PROGRESS（进行中） | 不允许 | — | 允许 | 不允许 |
| PENDING_REVIEW（待验收） | 不允许 | 允许 | — | 允许 |
| COMPLETED（已完成） | 不允许 | 不允许 | 不允许 | — |

> 说明：拖拽仅支持相邻状态间的合法流转。不允许跨状态拖拽（如从"待处理"直接拖到"已完成"）。提交验收（IN_PROGRESS → PENDING_REVIEW）需要进度为 100%，否则拒绝拖拽。

3. 若 IN_PROGRESS → PENDING_REVIEW，额外校验进度是否为 100%。
4. 更新任务状态。
5. 写入 TaskLog（操作日志：状态变更，原状态 → 新状态）。
6. 根据新状态触发相应通知。

**后置条件**:
- 更新 task 表 status 字段。
- 写入 task_log 表。
- 可能触发通知。

**异常与边界**:
- [状态流转不合法] → 返回 `ResultInfo(code=40100, message="不允许从{当前状态}变更为{目标状态}，请遵循状态流转规则")`
- [IN_PROGRESS → PENDING_REVIEW 但进度非 100%] → 返回 `ResultInfo(code=40060, message="任务进度必须为100%才能提交验收")`
- [任务被阻塞（isBlocked=true）且目标状态为 IN_PROGRESS] → 返回 `ResultInfo(code=40101, message="该任务被前置依赖阻塞，无法开始执行")`
- [任务不存在] → 返回 `ResultInfo(code=40401, message="任务不存在")`
- [用户无操作权限] → 返回 `ResultInfo(code=40309, message="无权变更该任务状态")`

**幂等性**: 是 — 若任务已处于目标状态，直接返回成功，不重复写入日志。

**示例**:

```json
// Request
{
  "taskId": 30001,
  "targetStatus": "IN_PROGRESS"
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": 30001,
    "previousStatus": "PENDING",
    "currentStatus": "IN_PROGRESS",
    "updatedAt": "2026-06-28T09:00:00"
  }
}
```

---

### 6.3 获取列表视图

**原型**: `\prototype\task-orchestration` — 列表视图页面

**接口**: `POST /v1/board/tasks/listView` → `ListViewReqVO → ResultInfo<PageResult<ListViewRespVO>>`

**前置条件**:
- 用户已登录
- 用户对查询范围具有数据权限

**输入** (ListViewReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 否 | 项目 ID |
| status | String | 否 | 状态筛选 |
| priority | String | 否 | 优先级筛选 |
| assigneeId | Long | 否 | 负责人筛选 |
| timeRange | String | 否 | 时间范围快捷筛选：TODAY / THIS_WEEK / THIS_MONTH / CUSTOM |
| startDateFrom | String | 否 | 自定义时间范围-起（timeRange=CUSTOM 时使用） |
| startDateTo | String | 否 | 自定义时间范围-止 |
| labels | List\<String\> | 否 | 标签筛选 |
| keyword | String | 否 | 关键词搜索 |
| sortField | String | 否 | 排序字段：CREATED_AT / END_TIME / PRIORITY / PROGRESS，默认 END_TIME |
| sortOrder | String | 否 | 排序方向：ASC / DESC，默认 ASC |
| pageNum | Integer | 是 | 页码 |
| pageSize | Integer | 是 | 每页条数 |

**输出** (ListViewRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | Long | 是 | 任务 ID |
| taskName | String | 是 | 任务名称 |
| assignees | List\<UserBriefVO\> | 是 | 负责人列表 |
| priority | String | 是 | 优先级 |
| status | String | 是 | 状态 |
| startTime | String | 是 | 开始时间 |
| endTime | String | 是 | 截止时间 |
| progress | Integer | 是 | 进度 |
| projectName | String | 是 | 所属项目名称 |
| isOverdue | Boolean | 是 | 是否逾期 |
| isBlocked | Boolean | 是 | 是否被阻塞 |

**行为**:
1. 根据用户数据权限和筛选条件查询任务。
2. 支持快捷时间范围筛选（今天/本周/本月/自定义）。
3. 按指定排序字段和方向排序。默认按截止时间升序。
4. 返回分页结果。

**后置条件**: 无副作用，仅读取数据。

**异常与边界**:
- [无匹配数据] → 返回空列表，total=0
- [timeRange=CUSTOM 但未提供日期范围] → 返回 `ResultInfo(code=40012, message="自定义时间范围需提供起止日期")`
- [sortField 值不合法] → 自动回退为默认值 END_TIME

**幂等性**: 是 — 查询操作不产生副作用。

**示例**:

```json
// Request
{
  "projectId": 1001,
  "status": null,
  "priority": "HIGH",
  "assigneeId": null,
  "timeRange": "THIS_WEEK",
  "startDateFrom": null,
  "startDateTo": null,
  "labels": null,
  "keyword": null,
  "sortField": "END_TIME",
  "sortOrder": "ASC",
  "pageNum": 1,
  "pageSize": 20
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "pageNum": 1,
    "pageSize": 20,
    "total": 12,
    "list": [
      {
        "taskId": 30001,
        "taskName": "完成用户登录模块开发",
        "assignees": [{ "userId": 2001, "name": "张三", "avatar": "..." }],
        "priority": "HIGH",
        "status": "IN_PROGRESS",
        "startTime": "2026-06-20T09:00:00",
        "endTime": "2026-07-05T18:00:00",
        "progress": 65,
        "projectName": "统一任务管理平台",
        "isOverdue": false,
        "isBlocked": false
      }
    ]
  }
}
```

---

### 7. 数据看板与统计分析

> 提供三级统计面板（个人、项目、部门），支持数据导出。帮助各层级用户通过量化数据掌握任务执行情况。

---

### 7.1 获取个人统计

**原型**: `\prototype\task-orchestration` — 个人工作台 / 统计面板

**接口**: `GET /v1/stats/personal` → `ResultInfo<PersonalStatsRespVO>`

**前置条件**:
- 用户已登录

**输入** (Query Parameters)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| 无 | — | — | 基于当前登录用户自动关联，无需额外参数 |

**输出** (PersonalStatsRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| metrics | PersonalMetricsVO | 是 | 6 项核心指标 |
| trendChart | List\<TrendPointVO\> | 是 | 任务完成率趋势折线图数据（最近 30 天，按日聚合） |
| priorityDistribution | List\<PriorityCountVO\> | 是 | 优先级分布饼图数据 |

**PersonalMetricsVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| currentUnfinished | Integer | 是 | 当前未完成总任务数（PENDING + IN_PROGRESS + PENDING_REVIEW） |
| totalCompleted | Integer | 是 | 已完成总任务数（COMPLETED，含历史全部） |
| dueIn7Days | Integer | 是 | 最近一周需完成任务数（截止在未来 7 天内的 PENDING + IN_PROGRESS） |
| dueIn30Days | Integer | 是 | 最近一个月需完成任务数（截止在未来 30 天内的 PENDING + IN_PROGRESS） |
| doneIn7Days | Integer | 是 | 最近一周已完成任务数（过去 7 天内状态变为 COMPLETED 的任务数） |
| doneIn30Days | Integer | 是 | 最近一个月已完成任务数（过去 30 天内状态变为 COMPLETED 的任务数） |

**TrendPointVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| date | String | 是 | 日期，yyyy-MM-dd |
| completionRate | Double | 是 | 当日累计完成率（%）= 已完成 / (已完成 + 未完成) * 100 |
| completedCount | Integer | 是 | 当日完成的任务数 |

**PriorityCountVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| priority | String | 是 | 优先级枚举值 |
| count | Integer | 是 | 该优先级的任务数量 |

**行为**:
1. 基于当前登录用户 ID 查询其负责和参与的所有任务。
2. 计算 6 项核心指标。
3. 查询最近 30 天的任务完成趋势数据。
4. 统计当前未完成任务的优先级分布。
5. 组装返回。

**后置条件**: 无副作用，仅读取数据。

**异常与边界**:
- [用户无任何任务] → 所有指标返回 0，trendChart 和 priorityDistribution 返回空列表

**幂等性**: 是 — 查询操作不产生副作用。

**示例**:

```json
// Request
GET /v1/stats/personal

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "metrics": {
      "currentUnfinished": 12,
      "totalCompleted": 85,
      "dueIn7Days": 3,
      "dueIn30Days": 8,
      "doneIn7Days": 5,
      "doneIn30Days": 18
    },
    "trendChart": [
      { "date": "2026-05-18", "completionRate": 82.5, "completedCount": 2 },
      { "date": "2026-05-19", "completionRate": 83.0, "completedCount": 1 },
      { "date": "2026-06-17", "completionRate": 87.6, "completedCount": 3 }
    ],
    "priorityDistribution": [
      { "priority": "URGENT", "count": 2 },
      { "priority": "HIGH", "count": 4 },
      { "priority": "MEDIUM", "count": 5 },
      { "priority": "LOW", "count": 1 }
    ]
  }
}
```

---

### 7.2 获取项目统计

**原型**: `\prototype\task-orchestration` — 项目详情页 / 统计 Tab

**接口**: `POST /v1/stats/project` → `ProjectStatsReqVO → ResultInfo<ProjectStatsRespVO>`

**前置条件**:
- 用户已登录
- 用户为该项目的 PM 或具有上级数据权限（部门经理）

**输入** (ProjectStatsReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 项目 ID |
| startDate | String | 否 | 统计时间范围-起，ISO 8601，默认项目开始时间 |
| endDate | String | 否 | 统计时间范围-止，ISO 8601，默认当前时间 |
| assigneeId | Long | 否 | 按成员筛选 |
| priority | String | 否 | 按优先级筛选 |
| status | String | 否 | 按状态筛选 |

**输出** (ProjectStatsRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| overview | ProjectOverviewVO | 是 | 项目总览数据 |
| memberBreakdown | List\<MemberStatsVO\> | 是 | 成员明细表格数据 |

**ProjectOverviewVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| metrics | ProjectMetricsVO | 是 | 6 项汇总指标 |
| overallProgress | Double | 是 | 项目整体进度（%），按任务加权平均计算 |
| statusDistribution | List\<StatusCountVO\> | 是 | 任务状态分布 |
| onTimeRate | Double | 是 | 按时完成率（%）= 按时完成的任务数 / 已完成任务总数 * 100 |

**ProjectMetricsVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| currentUnfinished | Integer | 是 | 当前未完成总任务数 |
| totalCompleted | Integer | 是 | 已完成总任务数 |
| dueIn7Days | Integer | 是 | 最近一周需完成任务数 |
| dueIn30Days | Integer | 是 | 最近一个月需完成任务数 |
| doneIn7Days | Integer | 是 | 最近一周已完成任务数 |
| doneIn30Days | Integer | 是 | 最近一个月已完成任务数 |

**StatusCountVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| status | String | 是 | 状态枚举值 |
| count | Integer | 是 | 该状态的任务数量 |

**MemberStatsVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| userId | Long | 是 | 成员 ID |
| userName | String | 是 | 成员姓名 |
| userAvatar | String | 否 | 成员头像 |
| currentUnfinished | Integer | 是 | 当前未完成数 |
| totalCompleted | Integer | 是 | 已完成数 |
| dueIn7Days | Integer | 是 | 一周内需完成数 |
| dueIn30Days | Integer | 是 | 一月内需完成数 |
| doneIn7Days | Integer | 是 | 一周内已完成数 |
| doneIn30Days | Integer | 是 | 一月内已完成数 |
| onTimeRate | Double | 是 | 按时完成率（%） |

**行为**:
1. 校验用户对该项目的数据权限。
2. 查询项目下所有任务，按筛选条件过滤。
3. 计算项目级 6 项汇总指标。
4. 计算整体进度（按各任务进度的加权平均或简单平均）。
5. 统计任务状态分布。
6. 计算按时完成率。
7. 按成员维度分别计算 6 项指标和按时完成率。
8. 成员明细按 currentUnfinished 降序排列。

**后置条件**: 无副作用，仅读取数据。

**异常与边界**:
- [项目不存在] → 返回 `ResultInfo(code=40403, message="项目不存在")`
- [用户无该项目的数据权限] → 返回 `ResultInfo(code=40310, message="无权查看该项目的统计数据")`
- [项目无任务] → 所有指标返回 0，memberBreakdown 返回空列表

**幂等性**: 是 — 查询操作不产生副作用。

**示例**:

```json
// Request
{
  "projectId": 1001,
  "startDate": null,
  "endDate": null,
  "assigneeId": null,
  "priority": null,
  "status": null
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "overview": {
      "metrics": {
        "currentUnfinished": 25,
        "totalCompleted": 60,
        "dueIn7Days": 8,
        "dueIn30Days": 18,
        "doneIn7Days": 10,
        "doneIn30Days": 30
      },
      "overallProgress": 68.5,
      "statusDistribution": [
        { "status": "PENDING", "count": 10 },
        { "status": "IN_PROGRESS", "count": 12 },
        { "status": "PENDING_REVIEW", "count": 3 },
        { "status": "COMPLETED", "count": 60 }
      ],
      "onTimeRate": 85.0
    },
    "memberBreakdown": [
      {
        "userId": 2001,
        "userName": "张三",
        "userAvatar": "...",
        "currentUnfinished": 5,
        "totalCompleted": 20,
        "dueIn7Days": 2,
        "dueIn30Days": 4,
        "doneIn7Days": 3,
        "doneIn30Days": 8,
        "onTimeRate": 90.0
      },
      {
        "userId": 2002,
        "userName": "王五",
        "userAvatar": "...",
        "currentUnfinished": 7,
        "totalCompleted": 15,
        "dueIn7Days": 3,
        "dueIn30Days": 5,
        "doneIn7Days": 2,
        "doneIn30Days": 7,
        "onTimeRate": 80.0
      }
    ]
  }
}
```

---

### 7.3 获取部门统计

**原型**: `\prototype\task-orchestration` — 部门管理页 / 统计面板

**接口**: `GET /v1/stats/department` → `ResultInfo<DepartmentStatsRespVO>`

**前置条件**:
- 用户已登录
- 用户角色为部门经理（DEPT_MANAGER）
- 数据权限范围：部门经理查看本部门数据

**输入** (Query Parameters)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| departmentId | Long | 否 | 部门 ID，部门经理自动关联本部门 |

**输出** (DepartmentStatsRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| departmentOverview | DeptOverviewVO | 是 | 部门总览数据 |
| projectDetails | List\<ProjectDetailStatsVO\> | 是 | 项目明细列表 |
| teamComparison | List\<TeamComparisonVO\> | 是 | 小组对比数据（柱状图） |

**DeptOverviewVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| departmentId | Long | 是 | 部门 ID |
| departmentName | String | 是 | 部门名称 |
| totalProjects | Integer | 是 | 项目总数 |
| activeProjects | Integer | 是 | 活跃项目数（进行中 + 规划中） |
| overallCompletionRate | Double | 是 | 总体完成率（%） |
| totalTasks | Integer | 是 | 任务总数 |
| completedTasks | Integer | 是 | 已完成任务数 |
| overdueTasks | Integer | 是 | 当前逾期任务数 |
| onTimeRate | Double | 是 | 按时完成率（%） |

**ProjectDetailStatsVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectId | Long | 是 | 项目 ID |
| projectName | String | 是 | 项目名称 |
| projectStatus | String | 是 | 项目状态 |
| totalTasks | Integer | 是 | 任务总数 |
| completedTasks | Integer | 是 | 已完成数 |
| inProgressTasks | Integer | 是 | 进行中数 |
| pendingTasks | Integer | 是 | 待处理数 |
| overdueTasks | Integer | 是 | 逾期数 |
| overallProgress | Double | 是 | 项目整体进度（%） |
| onTimeRate | Double | 是 | 按时完成率（%） |

**TeamComparisonVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| teamId | Long | 是 | 小组 ID |
| teamName | String | 是 | 小组名称 |
| completedTasks | Integer | 是 | 已完成任务数 |
| avgCompletionTime | Double | 是 | 平均完成时长（小时） |
| onTimeRate | Double | 是 | 按时完成率（%） |

**行为**:
1. 校验用户角色和数据权限。
2. 查询部门下所有项目。
3. 汇总部门级总览数据。
4. 逐项目计算统计明细。
5. 按小组维度计算对比数据（用于柱状图渲染）。

**后置条件**: 无副作用，仅读取数据。

**异常与边界**:
- [用户非部门经理] → 返回 `ResultInfo(code=40311, message="无权查看部门统计数据")`
- [部门不存在] → 返回 `ResultInfo(code=40404, message="部门不存在")`
- [部门下无项目] → projectDetails 和 teamComparison 返回空列表

**幂等性**: 是 — 查询操作不产生副作用。

**示例**:

```json
// Request
GET /v1/stats/department?departmentId=100

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "departmentOverview": {
      "departmentId": 100,
      "departmentName": "技术研发部",
      "totalProjects": 8,
      "activeProjects": 5,
      "overallCompletionRate": 72.3,
      "totalTasks": 320,
      "completedTasks": 231,
      "overdueTasks": 12,
      "onTimeRate": 83.5
    },
    "projectDetails": [
      {
        "projectId": 1001,
        "projectName": "统一任务管理平台",
        "projectStatus": "IN_PROGRESS",
        "totalTasks": 85,
        "completedTasks": 60,
        "inProgressTasks": 12,
        "pendingTasks": 10,
        "overdueTasks": 3,
        "overallProgress": 68.5,
        "onTimeRate": 85.0
      }
    ],
    "teamComparison": [
      {
        "teamId": 201,
        "teamName": "前端组",
        "completedTasks": 85,
        "avgCompletionTime": 28.5,
        "onTimeRate": 88.0
      },
      {
        "teamId": 202,
        "teamName": "后端组",
        "completedTasks": 92,
        "avgCompletionTime": 32.0,
        "onTimeRate": 80.5
      },
      {
        "teamId": 203,
        "teamName": "测试组",
        "completedTasks": 54,
        "avgCompletionTime": 18.0,
        "onTimeRate": 91.0
      }
    ]
  }
}
```

---

### 7.4 导出数据

**原型**: `\prototype\task-orchestration` — 统计面板 / 导出按钮

**接口**: `POST /v1/stats/export` → `ExportReqVO → ResultInfo<ExportRespVO>`

**前置条件**:
- 用户已登录
- 用户对导出范围具有数据权限

**输入** (ExportReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| exportType | String | 是 | 导出类型：PERSONAL / PROJECT / DEPARTMENT |
| projectId | Long | 条件必填 | 项目 ID，exportType=PROJECT 时必填 |
| departmentId | Long | 条件必填 | 部门 ID，exportType=DEPARTMENT 时必填 |
| startDate | String | 否 | 数据时间范围-起 |
| endDate | String | 否 | 数据时间范围-止 |
| filters | ExportFilterVO | 否 | 筛选条件（同对应统计面板的筛选参数） |

**ExportFilterVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| assigneeId | Long | 否 | 按成员筛选 |
| priority | String | 否 | 按优先级筛选 |
| status | String | 否 | 按状态筛选 |

**输出** (ExportRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| fileId | Long | 是 | 导出文件 ID |
| fileName | String | 是 | 文件名，如 "项目统计_统一任务管理平台_20260617.xlsx" |
| downloadUrl | String | 是 | 下载链接 |
| expiresAt | String | 是 | 下载链接过期时间（默认 24 小时后） |

**行为**:
1. 校验用户数据权限和导出范围。
2. 按 exportType 和筛选条件查询统计数据。
3. 生成 Excel 文件，包含以下 Sheet：
   - PERSONAL：个人任务明细表（任务名、状态、优先级、起止时间、预估/实际耗时、进度）
   - PROJECT：项目总览 Sheet + 成员明细 Sheet + 任务明细 Sheet
   - DEPARTMENT：部门总览 Sheet + 项目明细 Sheet + 小组对比 Sheet
4. 文件上传到文件存储服务，返回下载链接。
5. 写入系统日志（data_exported 事件）。

**后置条件**:
- 生成 Excel 文件并上传。
- 写入系统操作日志。

**异常与边界**:
- [用户无导出权限] → 返回 `ResultInfo(code=40312, message="无权导出该范围的数据")`
- [数据量过大（超过 10 万行）] → 返回 `ResultInfo(code=40110, message="导出数据量过大，请缩小筛选范围后重试")`
- [无数据可导出] → 返回 `ResultInfo(code=40111, message="当前筛选条件下无数据可导出")`
- [exportType=PROJECT 但未提供 projectId] → 返回 `ResultInfo(code=40013, message="项目类型导出必须指定项目ID")`

**幂等性**: 否 — 每次调用生成新的文件和下载链接。

**示例**:

```json
// Request
{
  "exportType": "PROJECT",
  "projectId": 1001,
  "departmentId": null,
  "startDate": "2026-06-01T00:00:00",
  "endDate": "2026-06-30T23:59:59",
  "filters": {
    "assigneeId": null,
    "priority": null,
    "status": null
  }
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "fileId": 70001,
    "fileName": "项目统计_统一任务管理平台_20260617.xlsx",
    "downloadUrl": "https://cdn.example.com/exports/70001.xlsx",
    "expiresAt": "2026-06-18T15:00:00"
  }
}
```

---

### 8. 消息通知

> 通过站内消息和邮件两种渠道推送任务相关通知，支持用户自定义通知偏好。

---

### 8.1 获取通知列表

**原型**: `\prototype\task-orchestration` — 页面顶部铃铛图标 / 通知列表面板

**接口**: `GET /v1/notify/notifications` → `ResultInfo<PageResult<NotificationRespVO>>`

**前置条件**:
- 用户已登录

**输入** (Query Parameters)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| isRead | Boolean | 否 | 筛选已读/未读，不传则查全部 |
| type | String | 否 | 通知类型筛选，枚举值见通知事件矩阵 |
| pageNum | Integer | 否 | 页码，默认 1 |
| pageSize | Integer | 否 | 每页条数，默认 20，最大 50 |

**输出** (NotificationRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| notificationId | Long | 是 | 通知 ID |
| type | String | 是 | 通知类型枚举值（如 TASK_ASSIGNED, TASK_OVERDUE 等） |
| title | String | 是 | 通知标题 |
| content | String | 是 | 通知内容 |
| isRead | Boolean | 是 | 是否已读 |
| relatedEntityType | String | 否 | 关联实体类型：TASK / PROJECT |
| relatedEntityId | Long | 否 | 关联实体 ID（用于点击跳转） |
| createdAt | String | 是 | 通知时间 |

**行为**:
1. 查询当前登录用户的通知列表。
2. 按创建时间倒序排列。
3. 支持按已读状态和通知类型筛选。
4. 返回分页结果。
5. 响应头或额外字段中返回未读总数（供铃铛角标展示）。

**后置条件**: 无副作用，仅读取数据。

**异常与边界**:
- [无通知数据] → 返回空列表，total=0
- [type 值不合法] → 忽略该筛选条件，返回全部类型

**幂等性**: 是 — 查询操作不产生副作用。

**示例**:

```json
// Request
GET /v1/notify/notifications?isRead=false&pageNum=1&pageSize=20

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "pageNum": 1,
    "pageSize": 20,
    "total": 5,
    "list": [
      {
        "notificationId": 100001,
        "type": "TASK_OVERDUE",
        "title": "任务已逾期",
        "content": "您负责的任务「完成用户登录模块开发」已超过截止时间（2026-07-05 18:00），请尽快处理。",
        "isRead": false,
        "relatedEntityType": "TASK",
        "relatedEntityId": 30001,
        "createdAt": "2026-07-06T00:00:00"
      },
      {
        "notificationId": 100000,
        "type": "TASK_SUBMITTED",
        "title": "任务提交验收",
        "content": "张三 已将任务「数据库设计评审」提交验收，请及时审核。",
        "isRead": false,
        "relatedEntityType": "TASK",
        "relatedEntityId": 30015,
        "createdAt": "2026-07-05T16:00:00"
      }
    ]
  }
}
```

---

### 8.2 标记已读

**原型**: `\prototype\task-orchestration` — 通知列表面板 / 已读按钮

**接口**: `POST /v1/notify/notifications/markRead` → `MarkReadReqVO → ResultInfo<MarkReadRespVO>`

**前置条件**:
- 用户已登录

**输入** (MarkReadReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| notificationIds | List\<Long\> | 否 | 要标记已读的通知 ID 列表，不传则标记全部已读 |

**输出** (MarkReadRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| markedCount | Integer | 是 | 实际标记已读的数量 |
| unreadCount | Integer | 是 | 操作后剩余未读数量 |

**行为**:
1. 若 notificationIds 非空，将指定的通知标记为已读（仅限当前用户的通知）。
2. 若 notificationIds 为空或未传，将当前用户所有未读通知标记为已读（全部已读功能）。
3. 返回标记数量和剩余未读数。

**后置条件**:
- 更新 notification 表 is_read 字段。

**异常与边界**:
- [notificationIds 中包含非当前用户的通知] → 忽略非本人通知，仅标记属于当前用户的
- [所有通知已读] → markedCount=0，unreadCount=0
- [notificationIds 为空列表] → 视为全部已读

**幂等性**: 是 — 已读通知重复标记不产生副作用。

**示例**:

```json
// Request — 标记单条
{
  "notificationIds": [100001]
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "markedCount": 1,
    "unreadCount": 4
  }
}

// Request — 全部已读
{
  "notificationIds": []
}

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "markedCount": 5,
    "unreadCount": 0
  }
}
```

---

### 8.3 获取通知偏好

**原型**: `\prototype\task-orchestration` — 个人设置页 / 通知偏好 Tab

**接口**: `GET /v1/notify/preferences` → `ResultInfo<NotifyPreferenceRespVO>`

**前置条件**:
- 用户已登录

**输入**: 无参数，基于当前登录用户。

**输出** (NotifyPreferenceRespVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| siteNotifyEnabled | Boolean | 是 | 站内通知全局开关，默认 true |
| emailNotifyEnabled | Boolean | 是 | 邮件通知全局开关，默认 true |
| eventTypeSettings | List\<EventTypeSettingVO\> | 是 | 按事件类型的单独开关列表 |
| quietHoursEnabled | Boolean | 是 | 免打扰时段开关 |
| quietHoursStart | String | 否 | 免打扰开始时间，HH:mm 格式，如 "22:00" |
| quietHoursEnd | String | 否 | 免打扰结束时间，HH:mm 格式，如 "08:00" |

**EventTypeSettingVO**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| eventType | String | 是 | 通知类型枚举值 |
| typeName | String | 是 | 类型中文名称 |
| siteEnabled | Boolean | 是 | 该类型的站内通知开关 |
| emailEnabled | Boolean | 是 | 该类型的邮件通知开关 |

**行为**:
1. 查询当前用户的通知偏好设置。
2. 若用户从未设置过偏好，返回系统默认值（全部开启，免打扰关闭）。

**后置条件**: 无副作用，仅读取数据。

**异常与边界**:
- [用户无任何偏好记录] → 返回系统默认偏好（全部开关开启，免打扰关闭）

**幂等性**: 是 — 查询操作不产生副作用。

**示例**:

```json
// Request
GET /v1/notify/preferences

// Response
{
  "code": 0,
  "message": "success",
  "data": {
    "siteNotifyEnabled": true,
    "emailNotifyEnabled": true,
    "eventTypeSettings": [
      { "eventType": "TASK_ASSIGNED", "typeName": "任务指派通知", "siteEnabled": true, "emailEnabled": true },
      { "eventType": "TASK_TRANSFERRED", "typeName": "任务转派通知", "siteEnabled": true, "emailEnabled": true },
      { "eventType": "TASK_COLLABORATOR", "typeName": "协作人变更通知", "siteEnabled": true, "emailEnabled": false },
      { "eventType": "TASK_SHARED", "typeName": "任务分享通知", "siteEnabled": true, "emailEnabled": false },
      { "eventType": "TASK_PROGRESS", "typeName": "进度更新通知", "siteEnabled": true, "emailEnabled": false },
      { "eventType": "TASK_SUBMITTED", "typeName": "提交完成通知", "siteEnabled": true, "emailEnabled": true },
      { "eventType": "TASK_APPROVED", "typeName": "验收通过通知", "siteEnabled": true, "emailEnabled": true },
      { "eventType": "TASK_REJECTED", "typeName": "验收驳回通知", "siteEnabled": true, "emailEnabled": true },
      { "eventType": "TASK_REVIEW_APPROVED", "typeName": "审批通过通知", "siteEnabled": true, "emailEnabled": true },
      { "eventType": "TASK_REVIEW_REJECTED", "typeName": "审批驳回通知", "siteEnabled": true, "emailEnabled": true },
      { "eventType": "TASK_DUE_SOON", "typeName": "即将到期提醒", "siteEnabled": true, "emailEnabled": true },
      { "eventType": "TASK_OVERDUE", "typeName": "逾期通知", "siteEnabled": true, "emailEnabled": true },
      { "eventType": "TASK_REVIEW_TIMEOUT", "typeName": "验收超时提醒", "siteEnabled": true, "emailEnabled": true },
      { "eventType": "PROJECT_APPROVAL", "typeName": "项目审批通知", "siteEnabled": true, "emailEnabled": true },
      { "eventType": "PROJECT_APPROVAL_RESULT", "typeName": "项目审批结果", "siteEnabled": true, "emailEnabled": true },
      { "eventType": "PROJECT_STATUS", "typeName": "项目状态变更", "siteEnabled": true, "emailEnabled": true },
      { "eventType": "COMMENT_MENTION", "typeName": "@提及通知", "siteEnabled": true, "emailEnabled": false },
      { "eventType": "TASK_COMPLETED_NOTIFY", "typeName": "任务完成通知", "siteEnabled": true, "emailEnabled": false }
    ],
    "quietHoursEnabled": true,
    "quietHoursStart": "22:00",
    "quietHoursEnd": "08:00"
  }
}
```

---

### 8.4 更新通知偏好

**原型**: `\prototype\task-orchestration` — 个人设置页 / 通知偏好 Tab / 保存按钮

**接口**: `PUT /v1/notify/preferences` → `UpdateNotifyPreferenceReqVO → ResultInfo<Void>`

**前置条件**:
- 用户已登录

**输入** (UpdateNotifyPreferenceReqVO)

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| siteNotifyEnabled | Boolean | 否 | 站内通知全局开关 |
| emailNotifyEnabled | Boolean | 否 | 邮件通知全局开关 |
| eventTypeSettings | List\<EventTypeSettingVO\> | 否 | 按事件类型的单独开关列表 |
| quietHoursEnabled | Boolean | 否 | 免打扰时段开关 |
| quietHoursStart | String | 否 | 免打扰开始时间，HH:mm 格式 |
| quietHoursEnd | String | 否 | 免打扰结束时间，HH:mm 格式 |

**输出**: `ResultInfo<Void>` — code=0 表示成功。

**行为**:
1. 按提交的字段逐项更新用户的通知偏好，未提交的字段保持不变。
2. 若开启免打扰时段，校验 quietHoursStart 和 quietHoursEnd 均非空且格式合法。
3. 若关闭全局站内通知开关，弹出二次确认："关闭后将不再收到任何站内通知，确认关闭？"
4. 若关闭全局邮件通知开关，弹出二次确认："关闭后将不再收到任何邮件通知，确认关闭？"
5. 保存偏好设置。

**后置条件**:
- 更新或创建 notify_preference 表记录。
- 后续所有通知的发送逻辑将参考此偏好设置。

**异常与边界**:
- [quietHoursStart 或 quietHoursEnd 格式不合法] → 返回 `ResultInfo(code=40120, message="免打扰时间格式不正确，请使用HH:mm格式")`
- [quietHoursEnabled=true 但缺少 start 或 end] → 返回 `ResultInfo(code=40121, message="开启免打扰时段需同时设置开始和结束时间")`

**幂等性**: 是 — 相同参数的重复调用产生相同结果。

**示例**:

```json
// Request
{
  "siteNotifyEnabled": true,
  "emailNotifyEnabled": true,
  "eventTypeSettings": [
    { "eventType": "TASK_PROGRESS", "siteEnabled": true, "emailEnabled": false },
    { "eventType": "COMMENT_MENTION", "siteEnabled": false, "emailEnabled": false }
  ],
  "quietHoursEnabled": true,
  "quietHoursStart": "22:00",
  "quietHoursEnd": "08:00"
}

// Response
{
  "code": 0,
  "message": "success",
  "data": null
}
```

---

#### 通知事件矩阵（参考表）

> 以下为系统所有通知事件的完整矩阵，标注了每种事件的通知渠道和接收人。此表供前后端开发参照实现通知发送逻辑。

| 事件类型枚举 | 事件名称 | 站内通知 | 邮件通知 | 接收人 |
|-------------|---------|:---:|:---:|------|
| TASK_ASSIGNED | 新任务指派 | 是 | 是 | 任务负责人 |
| TASK_TRANSFERRED | 任务被转派 | 是 | 是 | 新负责人 + 原负责人 |
| TASK_COLLABORATOR | 协作人变更 | 是 | 否 | 协作人（被添加/被移除） |
| TASK_SHARED | 任务被分享 | 是 | 否 | 被分享人 |
| TASK_PROGRESS | 任务进度更新 | 是 | 否 | 项目经理 + 协作人 |
| TASK_SUBMITTED | 任务提交完成（待验收） | 是 | 是 | 项目经理 |
| TASK_APPROVED | 任务验收通过 | 是 | 是 | 任务负责人 |
| TASK_REJECTED | 任务验收驳回 | 是 | 是 | 任务负责人 |
| TASK_REVIEW_APPROVED | 任务审批通过 | 是 | 是 | 任务创建人 |
| TASK_REVIEW_REJECTED | 任务审批驳回 | 是 | 是 | 任务创建人 |
| TASK_DUE_SOON | 任务即将到期（截止前24h） | 是 | 是 | 任务负责人 + 项目经理 |
| TASK_OVERDUE | 任务已逾期 | 是 | 是 | 任务负责人 + 项目经理（**不含部门经理**） |
| TASK_REVIEW_TIMEOUT | 验收超时未处理（48h） | 是 | 是 | 项目经理 |
| PROJECT_APPROVAL | 项目创建审批通知 | 是 | 是 | 各级审批人 |
| PROJECT_APPROVAL_RESULT | 项目审批结果通知 | 是 | 是 | 项目创建人 |
| PROJECT_STATUS | 项目状态变更 | 是 | 是 | 所有项目成员 |
| COMMENT_MENTION | 备注@提及 | 是 | 否 | 被@的人 |
| TASK_COMPLETED_NOTIFY | 上级查看消息（任务完成） | 是 | 否 | 上级经理 |

> **重要规则**: 任务逾期通知（TASK_OVERDUE）和即将到期通知（TASK_DUE_SOON）的接收人仅为"任务负责人 + 项目经理"，**不通知部门经理**。这是 v2.0 相比 v1.0 的关键变更。

**通知发送逻辑与偏好联动规则**:
1. 发送前先检查接收人的通知偏好设置。
2. 若站内通知全局开关关闭，跳过该渠道。
3. 若邮件通知全局开关关闭，跳过该渠道。
4. 若该事件类型的单独开关关闭，跳过对应渠道。
5. 若当前时间处于免打扰时段（quietHoursStart ~ quietHoursEnd），邮件通知延迟到免打扰结束后发送，站内通知正常发送。
6. 通知标题格式：`[任务编排系统] {事件类型} - {简要描述}`。
7. 邮件通知包含详情摘要和跳转链接。

---

### 9. 权限管理

**功能描述**：基于 RBAC 模型实现功能权限和数据权限的分层管控。

**优先级**：P0

---

### 9.1 获取角色列表

**原型**: `\prototype\task-orchestration` — 权限管理 / 角色列表页

**接口**: `GET /v1/rbac/roles` → `RoleListReqVO → ResultInfo<RoleListRespVO>`

**前置条件**:
- 用户已登录且拥有"权限管理"功能权限（系统管理员）

**输入** (RoleListReqVO)
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| includePreset | Boolean | 否 | 是否包含预设角色，默认 true |
| status | String | 否 | 角色状态筛选：ACTIVE / DISABLED，不传则返回全部 |

**输出** (RoleListRespVO)
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| total | Integer | 是 | 角色总数 |
| roles | List\<RoleItemVO\> | 是 | 角色列表 |

RoleItemVO:
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| roleId | Long | 是 | 角色 ID |
| roleCode | String | 是 | 角色编码，如 ADMIN、DEPT_MANAGER、PROJECT_MANAGER、MEMBER 或自定义编码 |
| roleName | String | 是 | 角色名称 |
| roleType | String | 是 | 角色类型：PRESET（预设）/ CUSTOM（自定义） |
| status | String | 是 | 状态：ACTIVE / DISABLED |
| description | String | 否 | 角色描述 |
| permissionCount | Integer | 是 | 已配置的权限项数量 |
| userCount | Integer | 是 | 拥有该角色的用户数量 |
| createdAt | String | 是 | 创建时间，ISO 8601 格式 |
| updatedAt | String | 是 | 最后更新时间，ISO 8601 格式 |

**行为**:
1. 校验当前用户是否具有"权限管理"功能权限。
2. 查询系统中所有角色记录，包括 4 个预设角色（ADMIN、DEPT_MANAGER、PROJECT_MANAGER、MEMBER）和所有自定义角色。
3. 按 `includePreset` 和 `status` 参数过滤结果。
4. 统计每个角色关联的权限项数量和用户数量。
5. 按角色类型（预设优先）和创建时间排序后返回。

**后置条件**: 无副作用，纯查询操作。

**异常与边界**:
- [用户无"权限管理"权限] → 返回 403，message: "无权限访问角色管理"
- [无匹配数据] → 返回空列表，total=0

**幂等性**: 是

**示例**:
```json
// Response
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 6,
    "roles": [
      {
        "roleId": 1,
        "roleCode": "ADMIN",
        "roleName": "系统管理员",
        "roleType": "PRESET",
        "status": "ACTIVE",
        "description": "系统级管理权限",
        "permissionCount": 42,
        "userCount": 2,
        "createdAt": "2026-01-01T00:00:00Z",
        "updatedAt": "2026-06-01T10:30:00Z"
      },
      {
        "roleId": 2,
        "roleCode": "DEPT_MANAGER",
        "roleName": "部门经理",
        "roleType": "PRESET",
        "status": "ACTIVE",
        "description": "管理本部门",
        "permissionCount": 28,
        "userCount": 8,
        "createdAt": "2026-01-01T00:00:00Z",
        "updatedAt": "2026-06-01T10:30:00Z"
      },
      {
        "roleId": 3,
        "roleCode": "PROJECT_MANAGER",
        "roleName": "项目经理/组长",
        "roleType": "PRESET",
        "status": "ACTIVE",
        "description": "管理项目",
        "permissionCount": 22,
        "userCount": 15,
        "createdAt": "2026-01-01T00:00:00Z",
        "updatedAt": "2026-06-01T10:30:00Z"
      },
      {
        "roleId": 4,
        "roleCode": "MEMBER",
        "roleName": "普通员工",
        "roleType": "PRESET",
        "status": "ACTIVE",
        "description": "执行任务",
        "permissionCount": 10,
        "userCount": 200,
        "createdAt": "2026-01-01T00:00:00Z",
        "updatedAt": "2026-06-01T10:30:00Z"
      }
    ]
  }
}
```

---

### 9.2 创建自定义角色

**原型**: `\prototype\task-orchestration` — 权限管理 / 新建角色弹窗

**接口**: `POST /v1/rbac/roles/create` → `CreateRoleReqVO → ResultInfo<CreateRoleRespVO>`

**前置条件**:
- 用户已登录且为系统管理员（ADMIN）
- 角色名称和角色编码在系统中不存在

**输入** (CreateRoleReqVO)
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| roleCode | String | 是 | 角色编码，大写字母和下划线组成，最长 50 字符，全局唯一，不可与预设角色编码重复 |
| roleName | String | 是 | 角色名称，最长 30 字符，全局唯一 |
| description | String | 否 | 角色描述，最长 200 字符 |
| permissionIds | List\<Long\> | 是 | 权限项 ID 集合，至少包含 1 项 |

**输出** (CreateRoleRespVO)
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| roleId | Long | 是 | 新创建角色的 ID |
| roleCode | String | 是 | 角色编码 |
| roleName | String | 是 | 角色名称 |
| roleType | String | 是 | 固定为 CUSTOM |
| permissionCount | Integer | 是 | 已配置的权限项数量 |
| createdAt | String | 是 | 创建时间，ISO 8601 格式 |

**行为**:
1. 校验当前用户是否为系统管理员（ADMIN），非管理员拒绝操作。
2. 校验 `roleCode` 和 `roleName` 的唯一性，不允许与已有角色重复。
3. 校验 `roleCode` 不可与四个预设角色编码（ADMIN、DEPT_MANAGER、PROJECT_MANAGER、MEMBER）相同。
4. 校验 `permissionIds` 中每个权限项 ID 的合法性。
5. 创建角色记录，写入 Role 表，`roleType` 设为 CUSTOM。
6. 批量写入角色-权限关联记录（Role-Permission 关联表）。
7. 记录操作日志：操作人、操作类型"创建角色"、角色信息。

**后置条件**: Role 表新增一条 CUSTOM 类型记录；Role-Permission 关联表新增多条关联记录；操作日志写入一条记录。

**异常与边界**:
- [用户非 ADMIN] → 返回 403，message: "仅系统管理员可创建角色"
- [roleCode 已存在] → 返回 400，message: "角色编码已存在，请修改后重试"
- [roleName 已存在] → 返回 400，message: "角色名称已存在，请修改后重试"
- [permissionIds 为空] → 返回 400，message: "请至少选择一项权限"
- [permissionIds 中包含不存在的权限项 ID] → 返回 400，message: "存在无效的权限项 ID"

**幂等性**: 否（每次调用创建新角色，但 roleCode/roleName 唯一约束会阻止重复创建）

**示例**:
```json
// Request
{
  "roleCode": "QA_LEADER",
  "roleName": "测试组长",
  "description": "负责测试团队的任务管理和验收",
  "permissionIds": [101, 102, 105, 201, 203, 301]
}

// Response
{
  "code": 200,
  "message": "success",
  "data": {
    "roleId": 10,
    "roleCode": "QA_LEADER",
    "roleName": "测试组长",
    "roleType": "CUSTOM",
    "permissionCount": 6,
    "createdAt": "2026-06-17T14:30:00Z"
  }
}
```

---

### 9.3 更新角色权限

**原型**: `\prototype\task-orchestration` — 权限管理 / 编辑角色权限页

**接口**: `PUT /v1/rbac/roles/update` → `UpdateRoleReqVO → ResultInfo<UpdateRoleRespVO>`

**前置条件**:
- 用户已登录且为系统管理员（ADMIN）
- 目标角色已存在

**输入** (UpdateRoleReqVO)
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| roleId | Long | 是 | 要更新的角色 ID |
| roleName | String | 否 | 角色名称，最长 30 字符。预设角色的名称不可修改 |
| description | String | 否 | 角色描述，最长 200 字符 |
| permissionIds | List\<Long\> | 否 | 新的权限项 ID 集合（全量替换），传空列表表示清除所有权限 |
| status | String | 否 | 角色状态：ACTIVE / DISABLED。预设角色不可停用 |

**输出** (UpdateRoleRespVO)
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| roleId | Long | 是 | 角色 ID |
| roleCode | String | 是 | 角色编码 |
| roleName | String | 是 | 角色名称（更新后） |
| permissionCount | Integer | 是 | 更新后的权限项数量 |
| status | String | 是 | 角色状态（更新后） |
| updatedAt | String | 是 | 更新时间，ISO 8601 格式 |

**行为**:
1. 校验当前用户是否为系统管理员（ADMIN），非管理员拒绝操作。
2. 根据 `roleId` 查询目标角色，不存在则返回错误。
3. 若目标角色为预设角色（roleType=PRESET）：
   - `roleCode` 不可修改。
   - `roleName` 不可修改。
   - `status` 不可设为 DISABLED。
   - `permissionIds` 可修改（允许调整预设角色的权限集合）。
4. 若传入了 `roleName`，校验唯一性（不与已有角色名称重复）。
5. 若传入了 `permissionIds`，执行全量替换：先删除该角色的所有 Role-Permission 关联记录，再批量插入新的关联记录。
6. 更新 Role 表中的 `roleName`、`description`、`status`、`updatedAt` 字段。
7. 角色变更即时生效，已分配该角色的用户在下次请求时即使用新的权限集合（无需重新登录）。
8. 记录操作日志：操作人、操作类型"更新角色权限"、变更前后对比。

**后置条件**: Role 表记录更新；Role-Permission 关联表全量替换（若传入了 permissionIds）；已分配该角色的用户权限即时变更；操作日志写入一条记录。

**异常与边界**:
- [用户非 ADMIN] → 返回 403，message: "仅系统管理员可修改角色权限"
- [roleId 对应的角色不存在] → 返回 404，message: "角色不存在"
- [预设角色尝试修改 roleCode] → 返回 400，message: "预设角色的编码不可修改"
- [预设角色尝试修改 roleName] → 返回 400，message: "预设角色的名称不可修改"
- [预设角色尝试设为 DISABLED] → 返回 400，message: "预设角色不可停用"
- [roleName 与其他角色重复] → 返回 400，message: "角色名称已存在，请修改后重试"
- [permissionIds 中包含不存在的权限项 ID] → 返回 400，message: "存在无效的权限项 ID"

**幂等性**: 是（相同参数重复调用，权限集合最终状态一致，全量替换模式）

**示例**:
```json
// Request
{
  "roleId": 10,
  "permissionIds": [101, 102, 105, 201, 203, 301, 302],
  "description": "负责测试团队的任务管理和验收，新增数据统计权限"
}

// Response
{
  "code": 200,
  "message": "success",
  "data": {
    "roleId": 10,
    "roleCode": "QA_LEADER",
    "roleName": "测试组长",
    "permissionCount": 7,
    "status": "ACTIVE",
    "updatedAt": "2026-06-17T15:00:00Z"
  }
}
```

---

### 9.4 获取用户权限

**原型**: `\prototype\task-orchestration` — 权限管理 / 用户权限详情页

**接口**: `GET /v1/rbac/permissions` → `UserPermissionReqVO → ResultInfo<UserPermissionRespVO>`

**前置条件**:
- 用户已登录
- 查询自身权限无需额外权限；查询他人权限需系统管理员角色

**输入** (UserPermissionReqVO)
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| userId | Long | 否 | 目标用户 ID，不传则查询当前登录用户自身权限 |

**输出** (UserPermissionRespVO)
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| userId | Long | 是 | 用户 ID |
| userName | String | 是 | 用户姓名 |
| roles | List\<RoleBriefVO\> | 是 | 用户拥有的角色列表（含预设和自定义） |
| functionalPermissions | List\<PermissionItemVO\> | 是 | 功能权限列表（所有角色权限的并集） |
| dataScope | DataScopeVO | 是 | 数据权限范围 |

RoleBriefVO:
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| roleId | Long | 是 | 角色 ID |
| roleCode | String | 是 | 角色编码 |
| roleName | String | 是 | 角色名称 |
| roleType | String | 是 | PRESET / CUSTOM |

PermissionItemVO:
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| permissionId | Long | 是 | 权限项 ID |
| module | String | 是 | 所属模块：org / project / task / board / stats / notify / rbac |
| action | String | 是 | 操作类型：create / read / update / delete / approve / export / manage |
| description | String | 是 | 权限描述 |

DataScopeVO:
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| scopeType | String | 是 | 数据范围类型：ALL（全公司）/ DEPARTMENT（本部门）/ PROJECT（所属项目）/ SELF（仅自身） |
| scopeRanges | List\<String\> | 是 | 具体范围说明列表，如 ["全公司所有数据"] 或 ["本部门项目及任务", "下属小组数据"] |
| canViewSubordinate | Boolean | 是 | 是否可查看下级数据 |
| canOperateSubordinate | Boolean | 是 | 是否可代替下级操作 |

**行为**:
1. 若 `userId` 未传，默认查询当前登录用户的权限。
2. 若 `userId` 已传且与当前用户不同，校验当前用户是否为系统管理员，非管理员拒绝查询他人权限。
3. 查询目标用户关联的所有角色（Role-User 关联表），包括预设角色和自定义角色。
4. 聚合所有角色的功能权限，取并集（同一权限项不重复）。
5. 根据用户的最高权限角色计算数据权限范围（DataScope），遵循"上级可见下级数据"原则：
   - ADMIN → scopeType=ORG（仅组织架构和用户账号数据）
   - DEPT_MANAGER → scopeType=DEPARTMENT
   - PROJECT_MANAGER → scopeType=PROJECT
   - MEMBER → scopeType=SELF
6. 若用户同时拥有多个角色，数据范围取最大并集。
7. 返回角色列表、功能权限列表和数据权限范围。

**后置条件**: 无副作用，纯查询操作。

**异常与边界**:
- [查询他人权限但当前用户非 ADMIN] → 返回 403，message: "无权限查看他人权限信息"
- [userId 对应的用户不存在] → 返回 404，message: "用户不存在"
- [用户未分配任何角色] → 返回空角色列表和空权限列表，dataScope.scopeType=SELF

**幂等性**: 是

**示例**:
```json
// Request: GET /v1/rbac/permissions?userId=58

// Response
{
  "code": 200,
  "message": "success",
  "data": {
    "userId": 58,
    "userName": "李伟",
    "roles": [
      {
        "roleId": 3,
        "roleCode": "PROJECT_MANAGER",
        "roleName": "项目经理/组长",
        "roleType": "PRESET"
      },
      {
        "roleId": 10,
        "roleCode": "QA_LEADER",
        "roleName": "测试组长",
        "roleType": "CUSTOM"
      }
    ],
    "functionalPermissions": [
      {
        "permissionId": 101,
        "module": "project",
        "action": "create",
        "description": "创建项目"
      },
      {
        "permissionId": 201,
        "module": "task",
        "action": "create",
        "description": "创建任务（免审批）"
      },
      {
        "permissionId": 202,
        "module": "task",
        "action": "approve",
        "description": "审批下属任务"
      },
      {
        "permissionId": 203,
        "module": "task",
        "action": "update",
        "description": "更新任务进度"
      }
    ],
    "dataScope": {
      "scopeType": "PROJECT",
      "scopeRanges": ["所管理项目的全部任务数据", "直属下属的个人任务数据"],
      "canViewSubordinate": true,
      "canOperateSubordinate": false
    }
  }
}
```

---

### 9.5 功能权限矩阵

> 本节为参考表，非接口定义。用于指导前端权限控制和后端鉴权中间件的实现。

#### 9.5.1 功能权限矩阵

| 权限项 | 系统管理员 | 部门经理 | 项目经理/组长 | 普通员工 |
|--------|:---:|:---:|:---:|:---:|
| 组织架构管理 | ✓ | ✗ | ✗ | ✗ |
| 用户账号管理 | ✓ | ✗ | ✗ | ✗ |
| 创建项目 | ✗ | ✓ | ✓（需部门经理审批） | ✓（需多级审批） |
| 编辑/删除项目 | ✗ | ✓（本部门项目） | ✓（自己创建的） | ✗ |
| 创建任务 | ✗ | ✓（本部门项目） | ✓（免审批） | ✓（需PM审批） |
| 审批任务 | ✗ | — | ✓（审批下属任务） | ✗ |
| 审批项目 | ✗ | ✓（审批下属项目） | ✓（审批下属项目） | ✗ |
| 确认任务完成 | ✗ | ✓ | ✓ | ✗ |
| 更新任务进度 | ✗ | ✓ | ✓ | ✓（自己的任务） |
| 查看数据看板 | ✗ | ✓（本部门） | ✓（所属项目） | ✓（仅个人） |
| 任务分享/添加协作人 | ✗ | ✓ | ✓ | ✓（自己的任务） |

> **与 v1.0 变更说明**：项目创建权限从"仅管理员/部门经理/项目经理"扩展为全员可发起（配合多级审批）；任务创建权限从"部分角色"扩展为全员可创建（配合一级审批）。系统管理员不参与具体业务操作（项目/任务的创建、编辑、审批、进度更新、分享等），仅负责组织架构管理、用户账号管理和系统配置（如审批链配置、角色权限配置）。

#### 9.5.2 数据权限

遵循"上级可见下级数据"原则：

| 角色 | 数据可见范围 |
|------|-------------|
| 系统管理员 | 组织架构数据和用户账号数据（不参与业务数据查看） |
| 部门经理 | 本部门及下属小组的所有项目、任务和人员数据 |
| 项目经理/组长 | 所管理项目的全部任务数据 + 直属下属的个人任务数据 |
| 普通员工 | 仅自己参与（负责或协作）的任务数据 |

上级可查看下级任务详情和进度，但不可代替操作。项目维度数据权限独立于组织架构。

---

### 10. 多端适配

**优先级**：P0（Web端），P1（手机APP端）

---

### 10.1 Web端全功能

**原型**: `\prototype\task-orchestration` — 全页面

**接口**: 复用所有模块接口（/v1/auth、/v1/user、/v1/org、/v1/project、/v1/task、/v1/board、/v1/stats、/v1/notify、/v1/rbac）

**前置条件**:
- 用户使用兼容浏览器访问

**行为**:
1. Web 端为完整功能版本，覆盖系统所有功能模块。
2. 响应式设计，最小支持宽度 1024px。
3. 所有数据看板、看板视图（拖拽交互）、甘特图、高级统计分析仅在 Web 端完整支持。
4. 组织管理和权限管理功能仅在 Web 端提供。

**支持的浏览器**:
| 浏览器 | 最低版本 |
|--------|---------|
| Chrome | 90+ |
| Edge | 90+ |
| Firefox | 88+ |
| Safari | 14+ |

**最低分辨率**: 1024 x 768

**后置条件**: 无副作用。

**异常与边界**:
- [浏览器版本低于要求] → 显示浏览器升级提示页
- [屏幕宽度低于 1024px] → 显示"请使用更大屏幕或切换至手机APP"提示

**幂等性**: 是（纯前端适配策略）

---

### 10.2 手机APP端核心功能

**原型**: `\prototype\task-orchestration` — 手机APP端页面

**接口**: 复用核心模块接口（/v1/auth、/v1/task、/v1/project、/v1/stats、/v1/notify），不含 /v1/org、/v1/rbac

**前置条件**:
- 用户已安装手机APP
- 适配 320px-768px 屏幕

**行为**:
1. 手机APP端提供核心功能的轻量化体验，聚焦任务执行和审批场景。
2. 登录方式支持手机号+验证码登录，登录态有效期 30 天，支持自动续期。
3. 任务备注编辑器为简化版本（纯文本输入，不支持富文本格式）。
4. 创建任务为简化版本，仅支持基础字段（任务名称、负责人、截止时间、优先级、描述）。
5. 任务看板仅提供列表视图，不支持拖拽交互的看板视图。
6. 统计面板仅支持个人统计，不提供项目级和部门级统计。
7. 组织管理和权限管理功能不在手机APP端提供。

**手机APP端功能支持矩阵**:

| 功能 | 支持程度 | 说明 |
|------|----------|------|
| 登录（手机号+验证码） | 完整支持 | 登录态有效期 30 天 |
| 个人统计面板 | 完整支持 | 6 项核心指标 + 完成率趋势图 |
| 任务列表查看 | 完整支持 | 支持筛选和排序 |
| 任务详情查看 | 完整支持 | 含进度、备注、日志 |
| 更新任务进度 | 完整支持 | 含填写本次耗时 |
| 添加任务备注 | 完整支持（简化编辑器） | 纯文本，不支持富文本 |
| 任务审批（通过/驳回） | 完整支持 | 项目经理可操作 |
| 任务完成确认（验收） | 完整支持 | 项目经理可操作 |
| 消息通知（站内） | 完整支持 | 铃铛图标 + 未读角标 + 列表 |
| 创建任务 | 简化版（基础字段） | 仅名称、负责人、截止时间、优先级、描述 |
| 项目审批 | 完整支持 | 多级审批的通过/驳回 |
| 任务看板 | 简化版（列表视图） | 不支持拖拽看板视图 |
| 甘特图 | 不支持 | — |
| 高级统计 | 简化版（仅个人统计） | 不提供项目级和部门级统计 |
| 组织管理 / 权限管理 | 不支持 | — |

**适配平台**:
| 平台 | 最低版本 |
|------|---------|
| iOS | 14+ |
| Android | 10+ |

**屏幕适配**: 320px - 768px

**后置条件**: 无副作用。

**异常与边界**:
- [设备系统版本低于要求] → 提示"请升级系统版本后使用"
- [网络断开] → 离线提示，已缓存数据可只读查看

**幂等性**: 是（纯前端适配策略）

---

## 枚举映射

> 页面展示文案与数据库存储值的对应关系。

### 项目状态 (ProjectStatus)

| 字段 | 值 | 文案 | 说明 |
|------|------|------|------|
| projectStatus | PENDING_APPROVAL | 待审批 | 项目刚创建，正在等待多级审批 |
| projectStatus | REJECTED | 已驳回 | 项目审批被驳回，创建人可修改后重新提交或放弃 |
| projectStatus | PLANNING | 规划中 | 审批通过，项目尚未启动，可编辑信息和添加成员 |
| projectStatus | IN_PROGRESS | 进行中 | 项目已启动，任务可正常执行 |
| projectStatus | PAUSED | 已暂停 | 项目暂停，未完成任务冻结，已完成任务数据保留 |
| projectStatus | COMPLETED | 已完成 | 所有任务已关闭，项目归档，只读 |
| projectStatus | CANCELLED | 已取消 | 项目取消，未完成任务自动取消，已完成数据保留 |

### 任务状态 (TaskStatus)

| 字段 | 值 | 文案 | 说明 |
|------|------|------|------|
| taskStatus | PENDING_APPROVAL | 待审批 | 普通员工创建的任务等待项目经理审批 |
| taskStatus | PENDING | 待处理 | 已创建/已审批，等待负责人开始执行 |
| taskStatus | IN_PROGRESS | 进行中 | 负责人正在执行任务 |
| taskStatus | PAUSED | 已暂停 | 任务临时暂停，不可更新进度 |
| taskStatus | PENDING_REVIEW | 待验收 | 负责人提交完成，等待项目经理验收 |
| taskStatus | COMPLETED | 已完成 | 验收通过，任务关闭，仅查看 |
| taskStatus | REJECTED | 已驳回 | 审批被驳回，创建人可修改重提或放弃 |
| taskStatus | CANCELLED | 已取消 | 任务被取消，仅查看 |
| taskStatus | OVERDUE | 已逾期 | 子状态，叠加在"进行中/待处理"上，显示逾期标记 |

### 任务优先级 (TaskPriority)

| 字段 | 值 | 文案 | 说明 |
|------|------|------|------|
| priority | URGENT | 紧急 | 红色色标 #EF4444，最高优先级 |
| priority | HIGH | 高 | 橙色色标 #F59E0B |
| priority | MEDIUM | 中 | 蓝色色标 #3B82F6，默认优先级 |
| priority | LOW | 低 | 灰色色标 #9CA3AF |

### 任务依赖类型 (DependencyType)

| 字段 | 值 | 文案 | 说明 |
|------|------|------|------|
| dependencyType | FS | 完成-开始 | 前置任务完成后，后续任务才能开始。典型场景：设计完成后才能开发 |
| dependencyType | FF | 完成-完成 | 前置任务完成后，后续任务才能完成。典型场景：测试完成后才能验收 |
| dependencyType | SS | 开始-开始 | 前置任务开始后，后续任务才能开始。典型场景：基础搭建开始后 UI 开发才能开始 |
| dependencyType | SF | 开始-完成 | 前置任务开始后，后续任务才能完成。典型场景：新系统上线后旧系统迁移才算完成 |

### 用户角色 (UserRole)

| 字段 | 值 | 文案 | 说明 |
|------|------|------|------|
| userRole | ADMIN | 系统管理员 | 系统级管理权限，负责组织架构管理、用户账号管理、全局配置 |
| userRole | DEPT_MANAGER | 部门经理 | 管理本部门及下属小组，审批下属项目，查看部门级数据 |
| userRole | PROJECT_MANAGER | 项目经理/组长 | 管理项目，审批和验收任务，创建任务免审批 |
| userRole | MEMBER | 普通员工 | 执行任务，创建任务需项目经理审批，查看个人级数据 |

### 项目内角色 (ProjectRole)

| 字段 | 值 | 文案 | 说明 |
|------|------|------|------|
| projectRole | PM | 项目经理 | 项目最高管理者，可管理项目成员、审批任务、验收任务、编辑项目信息 |
| projectRole | LEADER | 组长 | 项目内组长，协助项目经理管理，可创建任务（免审批） |
| projectRole | MEMBER | 组员 | 项目内普通成员，执行任务，创建任务需审批 |

### 通知类型 (NotificationType)

| 字段 | 值 | 文案 | 说明 |
|------|------|------|------|
| notificationType | TASK_ASSIGNED | 任务指派通知 | 新任务被指派给用户时触发。站内通知 ✓，邮件通知 ✓，接收人：任务负责人 |
| notificationType | TASK_TRANSFERRED | 任务转派通知 | 任务被转派给新负责人时触发。站内通知 ✓，邮件通知 ✓，接收人：新负责人 + 原负责人 |
| notificationType | TASK_COLLABORATOR | 协作人变更通知 | 被添加或移除为协作人时触发。站内通知 ✓，邮件通知 ✗，接收人：协作人 |
| notificationType | TASK_SHARED | 任务分享通知 | 任务被分享给用户时触发。站内通知 ✓，邮件通知 ✗，接收人：被分享人 |
| notificationType | TASK_PROGRESS | 进度更新通知 | 任务进度被更新时触发。站内通知 ✓，邮件通知 ✗，接收人：项目经理 + 协作人 |
| notificationType | TASK_SUBMITTED | 提交完成通知 | 任务被提交等待验收时触发。站内通知 ✓，邮件通知 ✓，接收人：项目经理 |
| notificationType | TASK_APPROVED | 验收通过通知 | 任务验收通过时触发。站内通知 ✓，邮件通知 ✓，接收人：任务负责人 |
| notificationType | TASK_REJECTED | 验收驳回通知 | 任务验收被驳回时触发。站内通知 ✓，邮件通知 ✓，接收人：任务负责人 |
| notificationType | TASK_REVIEW_APPROVED | 审批通过通知 | 普通员工自建任务被项目经理审批通过时触发。站内通知 ✓，邮件通知 ✓，接收人：任务创建人 |
| notificationType | TASK_REVIEW_REJECTED | 审批驳回通知 | 普通员工自建任务被项目经理审批驳回时触发。站内通知 ✓，邮件通知 ✓，接收人：任务创建人 |
| notificationType | TASK_DUE_SOON | 即将到期提醒 | 任务距截止时间不足 24 小时时触发。站内通知 ✓，邮件通知 ✓，接收人：任务负责人 + 项目经理 |
| notificationType | TASK_OVERDUE | 逾期通知 | 任务超过截止时间时触发。站内通知 ✓，邮件通知 ✓，接收人：任务负责人 + 项目经理（不含部门经理） |
| notificationType | TASK_REVIEW_TIMEOUT | 验收超时提醒 | 任务处于"待验收"状态超过 48 小时未处理时触发。站内通知 ✓，邮件通知 ✓，接收人：项目经理 |
| notificationType | PROJECT_APPROVAL | 项目审批通知 | 项目创建需要审批时触发。站内通知 ✓，邮件通知 ✓，接收人：各级审批人 |
| notificationType | PROJECT_APPROVAL_RESULT | 项目审批结果 | 项目审批完成（通过或驳回）时触发。站内通知 ✓，邮件通知 ✓，接收人：项目创建人 |
| notificationType | PROJECT_STATUS | 项目状态变更 | 项目状态发生变化时触发（启动/暂停/恢复/取消）。站内通知 ✓，邮件通知 ✓，接收人：所有项目成员 |
| notificationType | COMMENT_MENTION | @提及通知 | 任务备注中被 @ 提及时触发。站内通知 ✓，邮件通知 ✗，接收人：被@的人 |
| notificationType | TASK_COMPLETED_NOTIFY | 任务完成通知 | 任务完成时上级查看消息触发。站内通知 ✓，邮件通知 ✗，接收人：上级经理 |

> **与 v1.0 变更说明**：TASK_OVERDUE（任务逾期通知）接收人从"任务负责人 + 项目经理 + 部门经理"收窄为"任务负责人 + 项目经理"，不再通知部门经理。

---

## 非功能需求

| 类别 | 要求 | 验收标准 |
|------|------|---------|
| 性能 | 页面加载时间 | 首屏 < 2秒（4G 网络） |
| 性能 | 列表查询响应 | < 500ms |
| 性能 | 任务创建/更新 | < 1秒 |
| 性能 | 通知推送延迟 | 站内 < 5秒，邮件 < 30秒 |
| 性能 | 并发用户数 | 支持 500 人同时在线 |
| 安全 | 密码存储 | bcrypt 加密 |
| 安全 | 数据传输 | 全程 HTTPS |
| 安全 | 敏感操作 | 二次确认/验证 |
| 安全 | 操作日志 | 全量记录，保留 ≥ 1年 |
| 安全 | 登录异常 | 异地/多设备登录告警 |
| 安全 | 密码过期提醒 | 每 90 天提醒用户修改密码（非强制，仅提示） |
| 可用性 | 系统可用性 | ≥ 99.5% |
| 可用性 | 数据备份 | 每日自动备份，保留 30 天 |
| 兼容性 | Web 浏览器 | Chrome 90+、Edge 90+、Firefox 88+、Safari 14+ |
| 兼容性 | 手机APP | iOS 14+、Android 10+ |
| 兼容性 | 最低分辨率 | 1024x768 |

---

## 数据需求

| 事件名 | 触发条件 | 关键属性 | 用途 |
|--------|---------|---------|------|
| task_created | 创建任务 | 任务ID、创建人角色、项目ID | 分析任务创建来源和频率 |
| task_approved | 任务审批通过/驳回 | 任务ID、审批人、审批结果、耗时 | 监控审批效率 |
| task_status_changed | 任务状态变更 | 任务ID、原状态、新状态、操作人 | 分析任务流转效率 |
| task_progress_updated | 更新进度 | 任务ID、原进度、新进度、本次耗时、累计耗时、操作人 | 分析进度更新频率和工时偏差 |
| task_completed | 任务完成（验收通过） | 任务ID、预估工时、实际耗时、是否按时 | 绩效统计和复盘分析 |
| task_overdue | 任务逾期 | 任务ID、逾期天数、负责人 | 逾期率监控 |
| project_created | 项目创建 | 项目ID、创建人、审批级数 | 项目创建趋势 |
| project_approval | 项目审批操作 | 项目ID、审批人、审批层级、结果、耗时 | 审批效率监控 |
| user_login | 用户登录 | 用户ID、登录方式、设备类型 | 活跃度统计 |
| data_exported | 数据导出 | 用户ID、导出模块、数据量 | 数据安全审计 |

---

## 验收标准

| 编号 | 场景 | Given（前提） | When（操作） | Then（预期结果） |
|------|------|-------------|-------------|-----------------|
| AC-01 | 普通员工创建任务 | 用户A是普通员工，属于项目X | A在项目X中创建任务并提交 | 任务进入"待审批"状态，项目X的项目经理收到审批通知 |
| AC-02 | 项目经理审批任务 | 存在一个待审批任务 | 项目经理点击"通过" | 任务进入"待处理"状态，创建人收到审批通过通知 |
| AC-03 | 项目经理驳回任务 | 存在一个待审批任务 | 项目经理点击"驳回"并填写原因 | 任务进入"已驳回"状态，创建人收到驳回通知（含原因） |
| AC-04 | 经理自建任务免审批 | 用户B是项目经理，属于项目X | B在项目X中创建任务 | 任务直接进入"待处理"状态，无需审批 |
| AC-05 | 普通员工创建项目 | 用户C是普通员工 | C创建项目并提交 | 项目进入"待审批"状态，审批链显示为"项目经理→部门经理" |
| AC-06 | 项目多级审批-逐级通过 | 项目处于"待审批"状态，审批链为两级 | 项目经理通过审批 | 自动流转到部门经理审批，部门经理通过后项目进入"规划中" |
| AC-07 | 项目多级审批-任一级驳回 | 项目处于"待审批"状态 | 任一级审批人驳回 | 项目进入"已驳回"状态，创建人收到驳回通知 |
| AC-08 | 任务逾期通知 | 任务截止时间已过 | 系统定时检查发现逾期 | 仅任务负责人和项目经理收到逾期通知（不含部门经理） |
| AC-09 | 即将到期提醒 | 任务距截止时间不足24小时 | 系统定时检查 | 任务负责人和项目经理收到即将到期提醒 |
| AC-10 | 任务进度到100% | 任务处于"进行中"状态 | 负责人将进度更新到100% | 系统弹出"是否提交完成验收"确认框，确认后进入"待验收" |
| AC-11 | 验收超时催办 | 任务处于"待验收"状态超过48小时 | 系统定时检查 | 项目经理收到催办通知 |
| AC-12 | 数据权限隔离 | 普通员工A不属于项目Y | A尝试访问项目Y的任务 | 系统拒绝访问，提示无权限 |
| AC-13 | 循环依赖检测 | 任务A依赖任务B（FS关系） | 用户尝试创建B依赖A | 系统阻止并提示"检测到循环依赖" |
| AC-14 | 进度更新记录实际耗时 | 任务处于"进行中"状态 | 负责人更新进度至 50%，填写本次耗时 3 小时 | 进度更新成功，任务详情页显示"累计实际耗时：3 小时"，操作日志记录本次耗时 |
| AC-15 | 进度更新未填耗时 | 任务处于"进行中"状态 | 负责人更新进度至 30%，未填写本次耗时，点击保存 | 系统阻止保存，提示"请填写本次花费的时间（小时）" |
| AC-16 | 累计耗时在验收时展示 | 任务处于"待验收"状态，累计实际耗时 12 小时，预估工时 10 小时 | 项目经理打开验收面板 | 验收面板展示工时对比：预估 10 小时 / 实际 12 小时 / 偏差 +20% |
| AC-17 | 启动项目 | 项目处于"规划中"状态，已有成员和任务 | 项目负责人点击"启动项目"并确认 | 项目状态变为"进行中"，所有项目成员收到启动通知，任务可开始执行 |
| AC-18 | 暂停项目 | 项目处于"进行中"状态 | 项目负责人点击"暂停"并填写原因 | 项目状态变为"已暂停"，进行中的任务被冻结不可更新进度，成员收到暂停通知（含原因） |
| AC-19 | 恢复项目 | 项目处于"已暂停"状态 | 项目负责人点击"恢复项目"并确认 | 项目状态变回"进行中"，冻结的任务自动解冻，成员收到恢复通知 |
| AC-20 | 取消项目 | 项目处于"进行中"状态，有未完成任务 | 项目负责人输入取消原因和"确认取消" | 项目变为"已取消"，未完成任务自动取消，已完成数据保留，成员收到取消通知 |
| AC-21 | 放弃已驳回项目 | 项目处于"已驳回"状态 | 项目创建人点击"放弃项目"并确认 | 项目变为"已取消"，操作记录在日志中 |

---

## 排期建议

| 阶段 | 预估工时 | 依赖 | 风险点 |
|------|---------|------|--------|
| 需求评审与确认 | 1 周 | PRD 评审通过 | 多级审批流程的业务规则需与各方确认 |
| UI/UX 设计 | 3 周 | 需求确认 | 看板视图和甘特图的交互设计复杂度较高 |
| 后端开发 | 6 周 | 设计完成 | 审批引擎和权限模型的实现复杂度 |
| 前端开发（Web） | 5 周 | 设计完成，后端接口就绪 | 甘特图和看板的拖拽交互实现 |
| 前端开发（手机APP） | 3 周 | Web 端核心功能完成 | 与 Web 端的功能对齐 |
| 联调与集成测试 | 2 周 | 前后端开发完成 | 多端数据一致性 |
| UAT 用户验收测试 | 1 周 | 联调完成 | 用户反馈的功能调整 |
| 上线部署 | 0.5 周 | UAT 通过 | 数据迁移和灰度发布策略 |
| **合计** | **约 21.5 周** | | |

---

## 风险与依赖

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|---------|
| 多级审批流程需求变更 | 中 | 高 | 审批引擎设计为可配置化，支持灵活调整审批链 |
| 甘特图交互复杂度高 | 高 | 中 | 优先采用成熟的前端库，降低自研风险 |
| 组织架构数据不准确 | 中 | 高 | 上线前与 HR 部门确认完整组织数据，提供数据校验机制 |
| 员工使用意愿低 | 中 | 高 | 分阶段推广，先从项目经理和组长开始试点，收集反馈后全员推广 |
| 手机端功能对齐延迟 | 中 | 低 | 手机端聚焦核心功能，与 Web 端分期交付 |

---

## 附录

### A. 数据模型概要

**核心实体**：

| 序号 | 实体 | 说明 | 关键属性 |
|------|------|------|----------|
| 1 | Company | 公司 | 名称、编码 |
| 2 | Department | 部门 | 名称、编码、负责人ID、描述 |
| 3 | Team | 小组 | 名称、部门ID、组长ID、描述 |
| 4 | User | 用户 | 姓名、手机号、邮箱、部门ID、小组ID、角色、状态 |
| 5 | Project | 项目 | 名称、负责人ID、描述、起止时间、状态、标签、审批状态 |
| 6 | ProjectApproval | 项目审批记录 | 项目ID、审批人ID、审批层级、审批结果、审批时间 |
| 7 | ProjectMember | 项目成员 | 项目ID、用户ID、项目角色 |
| 8 | Task | 任务 | 名称、描述、项目ID、父任务ID、负责人ID、起止时间、预估工时、累计实际耗时、优先级、状态、进度 |
| 9 | TaskAssignee | 任务负责人 | 任务ID、用户ID（支持多人） |
| 10 | TaskCollaborator | 任务协作人 | 任务ID、用户ID |
| 11 | TaskDependency | 任务依赖 | 前置任务ID、后续任务ID、依赖类型 |
| 12 | TaskComment | 任务备注 | 任务ID、用户ID、内容、附件 |
| 13 | TaskTimeLog | 任务耗时记录 | 任务ID、用户ID、本次耗时（小时）、累计耗时、记录时间、关联进度值 |
| 14 | TaskLog | 任务操作日志 | 任务ID、操作类型、操作人ID、变更内容、时间 |
| 15 | Notification | 通知 | 接收人ID、类型、标题、内容、已读状态、关联实体 |
| 16 | ApprovalConfig | 审批配置 | 角色、审批级数、审批链模板 |
| 17 | Role | 角色 | 名称、权限集合 |
| 18 | Permission | 权限 | 模块、操作、描述 |

---

### B. 核心业务流程图

#### B.1 任务全生命周期

```mermaid
flowchart TD
    A[项目经理创建项目] --> B[项目多级审批]
    B --> C{审批结果}
    C -->|通过| D[添加项目成员]
    C -->|驳回| E[创建人修改重提或放弃]
    D --> F[创建任务]
    F --> G{创建人角色}
    G -->|经理/组长| H[任务状态: 待处理]
    G -->|普通员工| I[任务状态: 待审批]
    I --> J{项目经理审批}
    J -->|通过| H
    J -->|驳回| K[任务状态: 已驳回]
    K --> L{创建人操作}
    L -->|修改重提| I
    L -->|放弃| M[任务状态: 已取消]
    H --> N[负责人开始执行]
    N --> O[任务状态: 进行中]
    O --> P[更新进度 + 添加备注]
    P --> Q{进度100%?}
    Q -->|否| P
    Q -->|是| R[提交完成验收]
    R --> S[任务状态: 待验收]
    S --> T{项目经理验收}
    T -->|通过| U[任务状态: 已完成]
    T -->|驳回| O
    U --> V[记录复盘数据]
    V --> W[通知上级经理]
```

#### B.2 项目多级审批流程

```mermaid
flowchart TD
    A[用户发起创建项目] --> B[系统确定审批链]
    B --> C[项目进入待审批状态]
    C --> D[通知第一级审批人]
    D --> E{审批人操作}
    E -->|通过| F{还有下一级?}
    E -->|驳回| G[项目状态: 已驳回]
    F -->|是| H[通知下一级审批人]
    H --> E
    F -->|否| I[项目状态: 规划中]
    I --> J[通知创建人: 审批已通过]
    G --> K[通知创建人: 审批被驳回]
    K --> L{创建人操作}
    L -->|修改重提| C
    L -->|放弃| M[项目取消]
```

#### B.3 任务逾期处理流程

```mermaid
flowchart TD
    A[系统定时检查任务截止时间] --> B{距离截止<24h?}
    B -->|是| C[发送即将到期提醒给负责人+项目经理]
    B -->|否| D{已超过截止时间?}
    D -->|是| E[标记任务为逾期状态]
    E --> F[发送逾期通知给负责人+项目经理]
    F --> G{项目经理处理}
    G -->|调整截止时间| H[更新截止时间, 清除逾期标记]
    G -->|取消任务| I[任务取消]
    G -->|继续执行| J[保持逾期标记, 等待完成]
    D -->|否| K[无需处理]
```

---

### C. 术语表

| 术语 | 定义 |
|------|------|
| 任务编排 | 对项目和任务进行创建、分配、依赖管理、进度跟踪和统计分析的系统化管理过程 |
| 多级审批 | 项目创建时按组织层级逐级审批的流程，审批级数可配置 |
| 一级审批 | 任务创建时仅需一个审批人（项目经理）审批的流程 |
| 预估工时 | 任务创建时对完成任务所需时间的预估，以小时为单位 |
| 累计实际耗时 | 任务执行过程中，负责人每次更新进度时记录的"本次耗时"由系统自动累加的总和，以小时为单位 |
| 实际耗时 | 任务完成时记录的实际花费时间，用于复盘对比 |
| 验收 | 项目经理对负责人提交完成的任务进行确认的过程 |
| 阻塞 | 因前置任务未完成或依赖关系不满足，导致后续任务无法正常推进的状态 |
| 转派 | 将任务的负责人从当前人员变更为另一位项目成员 |
| 协作人 | 参与任务但不承担主要责任的成员，可查看和评论但不能更新进度 |
| 数据权限 | 基于组织架构控制用户可以查看的数据范围 |
| 功能权限 | 控制用户可以访问的菜单和执行的操作 |

---

### D. 数据量预估

| 数据表 | 预估行数（年） |
|--------|---------------|
| 用户表 | ~1,000 |
| 项目表 | ~500 |
| 项目审批记录 | ~2,000 |
| 任务表 | ~50,000 |
| 任务耗时记录 | ~200,000 |
| 任务操作日志 | ~500,000 |
| 通知表 | ~1,000,000 |

---

### E. 版本变更记录

| 版本 | 日期 | 变更内容 |
|------|------|----------|
| v1.0 | 2026-06-12 | 初始版本 |
| v2.0 | 2026-06-16 | 项目创建支持多级审批（按组织层级配置）；任务创建统一为一级审批（项目经理审批）；所有项目成员均可创建任务；经理/组长自建任务免审批；任务逾期通知接收人收窄为"任务负责人+项目经理"；项目状态新增"待审批"和"已驳回"；进度更新新增"实际耗时"量化字段（必填，按次记录，系统累计）；项目管理补充启动/暂停/恢复/取消/放弃五项操作详细说明；PRD 结构化为标准格式，补充验收标准、数据埋点、排期建议、风险评估 |
| v3.0 | 2026-06-17 | 按 API 级 PRD 模版重构文档结构；10个功能模块共61个接口转换为接口规格格式（接口签名/输入输出VO/行为步骤/Mermaid流程图/后置条件/异常与边界/幂等性/JSON示例）；保留全部业务逻辑、21项验收标准、数据埋点和排期建议；新增任务分享接口；补充密码90天过期提醒非功能需求；系统管理员权限收窄为仅组织架构管理+用户账号管理，不参与任何业务操作（项目/任务创建、审批、进度更新等全部移除）；项目审批链移除系统管理员作为审批人 |
