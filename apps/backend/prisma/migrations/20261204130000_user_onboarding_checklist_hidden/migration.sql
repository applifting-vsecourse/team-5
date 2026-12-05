-- "Začínáme" checklist after the onboarding guide (#239).
ALTER TABLE "user" ADD COLUMN "onboardingChecklistHidden" BOOLEAN NOT NULL DEFAULT false;

-- Accounts that already exist are not new users: they skip the checklist too.
UPDATE "user" SET "onboardingChecklistHidden" = true;
