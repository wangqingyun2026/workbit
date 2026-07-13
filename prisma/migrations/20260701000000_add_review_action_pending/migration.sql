-- AlterEnum: ReviewAction 新增 pending 值（审批进度"未操作"态，FR-PROJ-013 / BUG 2 修复）
ALTER TYPE "ReviewAction" ADD VALUE 'pending';
