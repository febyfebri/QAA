-- CreateTable
CREATE TABLE "TestSuite" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "parentSuiteId" TEXT,
    "owner" TEXT NOT NULL DEFAULT '',
    "tags" TEXT[],
    "defaultEnvironment" TEXT NOT NULL DEFAULT 'Staging',
    "browsers" TEXT[],
    "runMode" TEXT NOT NULL DEFAULT 'parallel',
    "maxWorkers" INTEGER NOT NULL DEFAULT 4,
    "retryCount" INTEGER NOT NULL DEFAULT 2,
    "timeoutSeconds" INTEGER NOT NULL DEFAULT 120,
    "stopOnFailure" BOOLEAN NOT NULL DEFAULT false,
    "runOnSchedule" BOOLEAN NOT NULL DEFAULT true,
    "cronPreset" TEXT NOT NULL DEFAULT 'daily',
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "cronExpression" TEXT NOT NULL DEFAULT '0 2 * * *',
    "notifyOnFailure" BOOLEAN NOT NULL DEFAULT true,
    "slackChannel" TEXT NOT NULL DEFAULT '#qa-alerts',
    "emailRecipients" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'Passed',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TestSuite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TestSuite_name_idx" ON "TestSuite"("name");

-- CreateIndex
CREATE INDEX "TestSuite_owner_idx" ON "TestSuite"("owner");

-- CreateIndex
CREATE INDEX "TestSuite_status_idx" ON "TestSuite"("status");

-- AddForeignKey
ALTER TABLE "TestSuite" ADD CONSTRAINT "TestSuite_parentSuiteId_fkey" FOREIGN KEY ("parentSuiteId") REFERENCES "TestSuite"("id") ON DELETE SET NULL ON UPDATE CASCADE;

