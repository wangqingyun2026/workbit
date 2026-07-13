-- 对齐 schema 至 PRD：历史补齐（init 18表/旧枚举 → 24表/9态/6态/10类）+ 本轮字段修正
--   A. Project: leaderId → ownerId（RENAME 保数据）
--   B. Task: + pausedAt / pauseReason（paused 态支撑，FR-TASK-026/027）
--   C. User: departmentId 收紧 NOT NULL（回填 NULL 到根部门，避免审批人解析落空）

-- Enum: NotificationType +4
ALTER TYPE "NotificationType" ADD VALUE 'project_approval_request';
ALTER TYPE "NotificationType" ADD VALUE 'project_approval_result';
ALTER TYPE "NotificationType" ADD VALUE 'project_created';
ALTER TYPE "NotificationType" ADD VALUE 'project_member_added';

-- Enum: ProjectStatus +3
ALTER TYPE "ProjectStatus" ADD VALUE 'pending_approval';
ALTER TYPE "ProjectStatus" ADD VALUE 'cancelled';
ALTER TYPE "ProjectStatus" ADD VALUE 'rejected';

-- Enum: TaskStatus +2
ALTER TYPE "TaskStatus" ADD VALUE 'pending_approval';
ALTER TYPE "TaskStatus" ADD VALUE 'paused';

-- A. Project: 重命名 leaderId → ownerId（保留数据与外键）
ALTER TABLE "Project" RENAME COLUMN "leaderId" TO "ownerId";
ALTER TABLE "Project" RENAME CONSTRAINT "Project_leaderId_fkey" TO "Project_ownerId_fkey";
DROP INDEX "Project_leaderId_idx";
CREATE INDEX "Project_ownerId_idx" ON "Project"("ownerId");
ALTER TABLE "Project" ADD COLUMN "currentApprovalLevel" INTEGER;
ALTER TABLE "Project" ADD COLUMN "currentApproverId" UUID;

-- B. Task: 暂停字段（paused 态）
ALTER TABLE "Task" ADD COLUMN "pausedAt" TIMESTAMP(3);
ALTER TABLE "Task" ADD COLUMN "pauseReason" TEXT;

-- C. User: departmentId 必填（Department 为空时先建默认根部门，回填 NULL，再收紧 + 重建外键为 RESTRICT）
INSERT INTO "Department" (id, name, path, "level", sort, "createdAt", "updatedAt")
SELECT gen_random_uuid(), '总公司', '/', 0, 0, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM "Department");
UPDATE "User" SET "departmentId" = (SELECT "id" FROM "Department" ORDER BY "level" ASC, "createdAt" ASC LIMIT 1) WHERE "departmentId" IS NULL;
ALTER TABLE "User" DROP CONSTRAINT "User_departmentId_fkey";
ALTER TABLE "User" ALTER COLUMN "departmentId" SET NOT NULL;
ALTER TABLE "User" ADD CONSTRAINT "User_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 历史补齐：6 张新表
CREATE TABLE "ProjectApproval" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "approverId" UUID NOT NULL,
    "level" INTEGER NOT NULL,
    "action" "ReviewAction" NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectApproval_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TaskProjectLink" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskProjectLink_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Tag" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TaskTag" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "tagId" UUID NOT NULL,

    CONSTRAINT "TaskTag_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TaskProgressLog" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "hours" DOUBLE PRECISION NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskProgressLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TaskWatcher" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskWatcher_pkey" PRIMARY KEY ("id")
);

-- 索引
CREATE INDEX "ProjectApproval_projectId_idx" ON "ProjectApproval"("projectId");
CREATE INDEX "ProjectApproval_approverId_idx" ON "ProjectApproval"("approverId");
CREATE INDEX "TaskProjectLink_projectId_idx" ON "TaskProjectLink"("projectId");
CREATE UNIQUE INDEX "TaskProjectLink_taskId_projectId_key" ON "TaskProjectLink"("taskId", "projectId");
CREATE INDEX "Tag_projectId_idx" ON "Tag"("projectId");
CREATE UNIQUE INDEX "Tag_projectId_name_key" ON "Tag"("projectId", "name");
CREATE UNIQUE INDEX "TaskTag_taskId_tagId_key" ON "TaskTag"("taskId", "tagId");
CREATE INDEX "TaskProgressLog_taskId_idx" ON "TaskProgressLog"("taskId");
CREATE INDEX "TaskWatcher_userId_idx" ON "TaskWatcher"("userId");
CREATE UNIQUE INDEX "TaskWatcher_taskId_userId_key" ON "TaskWatcher"("taskId", "userId");

-- 外键（Project_ownerId_fkey / User_departmentId_fkey 已由上方 RENAME/重建处理）
ALTER TABLE "Project" ADD CONSTRAINT "Project_currentApproverId_fkey" FOREIGN KEY ("currentApproverId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ProjectApproval" ADD CONSTRAINT "ProjectApproval_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectApproval" ADD CONSTRAINT "ProjectApproval_approverId_fkey" FOREIGN KEY ("approverId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TaskProjectLink" ADD CONSTRAINT "TaskProjectLink_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TaskProjectLink" ADD CONSTRAINT "TaskProjectLink_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Tag" ADD CONSTRAINT "Tag_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TaskTag" ADD CONSTRAINT "TaskTag_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TaskTag" ADD CONSTRAINT "TaskTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TaskProgressLog" ADD CONSTRAINT "TaskProgressLog_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TaskProgressLog" ADD CONSTRAINT "TaskProgressLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TaskWatcher" ADD CONSTRAINT "TaskWatcher_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TaskWatcher" ADD CONSTRAINT "TaskWatcher_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
