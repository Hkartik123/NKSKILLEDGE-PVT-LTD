-- CreateTable
CREATE TABLE "skill_test_sessions" (
    "_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "skill_test_sessions_pkey" PRIMARY KEY ("_id")
);

CREATE TABLE "skill_test_registrations" (
    "_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "skill_test_registrations_pkey" PRIMARY KEY ("_id")
);

CREATE TABLE "skill_test_payments" (
    "_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "skill_test_payments_pkey" PRIMARY KEY ("_id")
);

CREATE TABLE "hall_tickets" (
    "_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "hall_tickets_pkey" PRIMARY KEY ("_id")
);

CREATE TABLE "hall_ticket_verifications" (
    "_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "hall_ticket_verifications_pkey" PRIMARY KEY ("_id")
);

CREATE TABLE "skill_test_audit_logs" (
    "_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "skill_test_audit_logs_pkey" PRIMARY KEY ("_id")
);

CREATE INDEX "skill_test_sessions_created_at_idx" ON "skill_test_sessions"("created_at");
CREATE INDEX "skill_test_registrations_created_at_idx" ON "skill_test_registrations"("created_at");
CREATE INDEX "skill_test_payments_created_at_idx" ON "skill_test_payments"("created_at");
CREATE INDEX "hall_tickets_created_at_idx" ON "hall_tickets"("created_at");
CREATE INDEX "hall_ticket_verifications_created_at_idx" ON "hall_ticket_verifications"("created_at");
CREATE INDEX "skill_test_audit_logs_created_at_idx" ON "skill_test_audit_logs"("created_at");
