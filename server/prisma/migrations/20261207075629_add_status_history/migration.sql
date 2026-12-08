-- CreateTable
CREATE TABLE "StatusHistory" (
    "id" SERIAL NOT NULL,
    "applicationId" TEXT NOT NULL,
    "toStatus" "Status" NOT NULL,
    "fromStatus" "Status",
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StatusHistory_applicationId_changedAt_id_idx" ON "StatusHistory"("applicationId", "changedAt", "id");

-- AddForeignKey
ALTER TABLE "StatusHistory" ADD CONSTRAINT "StatusHistory_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "StatusHistory" ("applicationId", "toStatus", "fromStatus")
SELECT id, status, NULL FROM "Application";