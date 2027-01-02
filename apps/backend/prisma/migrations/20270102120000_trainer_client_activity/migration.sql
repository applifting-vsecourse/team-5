-- CreateTable
CREATE TABLE "trainer_client_activity" (
    "trainerId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "month" CHAR(7) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trainer_client_activity_pkey" PRIMARY KEY ("trainerId","month","clientId")
);

-- CreateIndex
CREATE INDEX "trainer_client_activity_clientId_idx" ON "trainer_client_activity"("clientId");

-- AddForeignKey
ALTER TABLE "trainer_client_activity" ADD CONSTRAINT "trainer_client_activity_trainerId_fkey" FOREIGN KEY ("trainerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trainer_client_activity" ADD CONSTRAINT "trainer_client_activity_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
