-- The earlier adoption migration is already applied. Preserve its checksum.
-- Apply this correction only to the isolated Better Auth development database.
BEGIN;

DO $$
BEGIN
  IF current_database() NOT IN ('ai_support_better_auth', 'ai_support_ba_shadow') THEN
    RAISE EXCEPTION 'Better Auth correction requires an isolated Better Auth database';
  END IF;
END $$;

-- Rename in place: existing rows and foreign key references are preserved.
ALTER TABLE "user" RENAME TO "users";
ALTER TABLE "users" RENAME CONSTRAINT "user_pkey" TO "users_pkey";
ALTER INDEX "user_email_key" RENAME TO "users_email_key";

ALTER TABLE "users" ADD CONSTRAINT "users_role_check"
  CHECK ("role" IN ('CUSTOMER', 'AGENT', 'ADMIN'));

CREATE UNIQUE INDEX "account_providerId_accountId_key"
  ON "account"("providerId", "accountId");

-- User.role is now TEXT, protected by users_role_check.
DROP TYPE "Role";

COMMIT;
