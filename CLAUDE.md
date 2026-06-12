# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**当前项目：** 内部项目管理和任务管理 Web 应用（公司内部使用）

**功能范围：**

- 自建组织架构管理（部门、用户、层级关系）
- RBAC 角色权限 + 组织架构数据权限（上级可见下级数据、跨层级指派）
- 项目管理（创建、成员、审核人配置、产品线标签、归档/恢复）
- 任务管理（7 状态机、审核门禁、子任务、协作人、看板拖拽、文件附件、工时预估/实际）
- 工作台（权限驱动的个人数据聚合看板）
- 日历视图（多维度着色筛选）
- 复盘统计（个人/项目/团队三维 + 周报/月报 + 数据导出）
- 站内通知 + 飞书消息推送（用户级偏好配置）
- 操作日志（审计哈希链预留）

**技术栈：** Next.js 14 (App Router + API Routes + NextAuth.js) · Tailwind CSS · Prisma ORM + PostgreSQL 15 (18 张表) · Redis 7 · PWA

**用户：** 王青云，区块链产品经理，使用 AI 工具做全栈闭环开发。

**设计文档：** `docs/superpowers/specs/2026-06-12-project-management-design.md`

## Build / Test / Lint

_No codebase yet — add commands once the project is initialized._

## Architecture

_No codebase yet — add commands once code is added._
