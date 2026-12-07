/*
  Warnings:

  - You are about to drop the column `pendingCommandId` on the `Junction` table. All the data in the column will be lost.
  - You are about to drop the column `pendingCommandSignals` on the `Junction` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Junction" DROP COLUMN "pendingCommandId",
DROP COLUMN "pendingCommandSignals";

-- AlterTable
ALTER TABLE "JunctionState" ADD COLUMN     "pendingCommandId" TEXT,
ADD COLUMN     "pendingCommandSignals" JSONB;
