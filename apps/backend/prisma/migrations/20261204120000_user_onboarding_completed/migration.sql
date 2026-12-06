-- Onboarding guide after the first sign-in (#239).
ALTER TABLE "user" ADD COLUMN "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false;

-- Accounts that already exist are not new users: they skip the guide.
UPDATE "user" SET "onboardingCompleted" = true;
