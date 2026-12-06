CREATE INDEX "training_goal_createdById_idx" ON "training_goal"("createdById");
CREATE INDEX "scheduled_training_createdById_idx" ON "scheduled_training"("createdById");
CREATE INDEX "workout_log_goalId_idx" ON "workout_log"("goalId");
CREATE INDEX "workout_log_trainingId_idx" ON "workout_log"("trainingId");
CREATE INDEX "workout_log_authorId_idx" ON "workout_log"("authorId");
CREATE INDEX "dog_discipline_disciplineId_idx" ON "dog_discipline"("disciplineId");
CREATE INDEX "training_email_notification_recipientId_idx" ON "training_email_notification"("recipientId");
CREATE INDEX "training_email_notification_event_actorId_idx" ON "training_email_notification_event"("actorId");
