-- CreateEnum
CREATE TYPE "trainer_payment_status" AS ENUM ('SUCCEEDED', 'DECLINED');

-- CreateTable
CREATE TABLE "trainer_payment" (
    "id" TEXT NOT NULL,
    "trainerId" TEXT NOT NULL,
    "month" CHAR(7) NOT NULL,
    "amountCzk" INTEGER NOT NULL,
    "activeClients" INTEGER NOT NULL,
    "status" "trainer_payment_status" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trainer_payment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "trainer_payment_trainerId_month_idx" ON "trainer_payment"("trainerId", "month");

-- AddForeignKey
ALTER TABLE "trainer_payment" ADD CONSTRAINT "trainer_payment_trainerId_fkey" FOREIGN KEY ("trainerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
