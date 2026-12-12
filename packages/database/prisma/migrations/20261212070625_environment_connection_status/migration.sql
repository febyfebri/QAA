-- AlterTable
ALTER TABLE "Environment" ADD COLUMN     "lastCheckedAt" TIMESTAMP(3),
ADD COLUMN     "lastLatencyMs" INTEGER,
ADD COLUMN     "lastStatus" TEXT,
ADD COLUMN     "lastStatusText" TEXT;
