-- Add creator tracking to Project (FR-DASH-004 我发起的审批追踪)
-- creatorId = 发起人（不可变），区别于 ownerId = 负责人（FR-PROJ-014 可转让）

ALTER TABLE "Project" ADD COLUMN "creatorId" UUID;

-- 回填历史数据：转让前 creator == owner，以当前负责人近似创建人
UPDATE "Project" SET "creatorId" = "ownerId" WHERE "creatorId" IS NULL;

ALTER TABLE "Project" ALTER COLUMN "creatorId" SET NOT NULL;

ALTER TABLE "Project"
  ADD CONSTRAINT "Project_creatorId_fkey"
  FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "Project_creatorId_idx" ON "Project"("creatorId");
