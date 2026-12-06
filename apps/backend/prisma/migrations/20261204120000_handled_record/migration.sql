-- A trainer's "Vyřízeno" on a client's record (#83, čeká na reakci).
CREATE TABLE "handled_record" (
    "trainerId" TEXT NOT NULL,
    "workoutLogId" TEXT NOT NULL,
    "handledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "handled_record_pkey" PRIMARY KEY ("trainerId","workoutLogId")
);

CREATE INDEX "handled_record_workoutLogId_idx" ON "handled_record"("workoutLogId");

ALTER TABLE "handled_record" ADD CONSTRAINT "handled_record_trainerId_fkey" FOREIGN KEY ("trainerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "handled_record" ADD CONSTRAINT "handled_record_workoutLogId_fkey" FOREIGN KEY ("workoutLogId") REFERENCES "workout_log"("id") ON DELETE CASCADE ON UPDATE CASCADE;
