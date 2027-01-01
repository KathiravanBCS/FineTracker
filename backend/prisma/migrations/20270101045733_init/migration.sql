-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "citext";

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(150),
    "email" CITEXT,
    "phone_number" VARCHAR(20),
    "role" VARCHAR(20) NOT NULL DEFAULT 'USER',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_email_verified" BOOLEAN NOT NULL DEFAULT false,
    "is_phone_verified" BOOLEAN NOT NULL DEFAULT false,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3),
    "deleted_at" TIMESTAMPTZ(3),
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "deleted_by" INTEGER,

    CONSTRAINT "pk_users" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_authentications" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "provider" VARCHAR(20) NOT NULL,
    "provider_user_id" VARCHAR(255),
    "password_hash" VARCHAR(255),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3),
    "deleted_at" TIMESTAMPTZ(3),
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "deleted_by" INTEGER,

    CONSTRAINT "pk_user_authentications" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "device_name" VARCHAR(100),
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "replaced_by_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_used_at" TIMESTAMPTZ(3),

    CONSTRAINT "pk_refresh_tokens" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "notes" TEXT,
    "status" VARCHAR(20) NOT NULL DEFAULT 'TODO',
    "priority" VARCHAR(10) NOT NULL DEFAULT 'MEDIUM',
    "due_date" DATE,
    "completed_at" TIMESTAMPTZ(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "modified_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "pk_tasks" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "habits" (
    "id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "frequency" VARCHAR(10) NOT NULL DEFAULT 'DAILY',
    "target_per_period" INTEGER NOT NULL DEFAULT 1,
    "color" VARCHAR(9),
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "modified_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "pk_habits" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "habit_logs" (
    "id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "habit_id" UUID NOT NULL,
    "log_date" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "note" VARCHAR(500),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "modified_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "pk_habit_logs" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expenses" (
    "id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'INR',
    "category" VARCHAR(50) NOT NULL,
    "note" VARCHAR(500),
    "payment_method" VARCHAR(20),
    "spent_on" DATE NOT NULL,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "modified_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "pk_expenses" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_users_email" ON "users"("email") WHERE ("email" IS NOT NULL);

-- CreateIndex
CREATE UNIQUE INDEX "uq_users_phone_number" ON "users"("phone_number") WHERE ("phone_number" IS NOT NULL);

-- CreateIndex
CREATE UNIQUE INDEX "uq_user_authentications_user_id_provider" ON "user_authentications"("user_id", "provider");

-- CreateIndex
CREATE UNIQUE INDEX "uq_user_authentications_provider_provider_user_id" ON "user_authentications"("provider", "provider_user_id") WHERE ("provider_user_id" IS NOT NULL);

-- CreateIndex
CREATE INDEX "ix_refresh_tokens_user_id" ON "refresh_tokens"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_refresh_tokens_token_hash" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "ix_tasks_user_id_updated_at" ON "tasks"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "ix_habits_user_id_updated_at" ON "habits"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "ix_habit_logs_user_id_updated_at" ON "habit_logs"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "ix_habit_logs_habit_id_log_date" ON "habit_logs"("habit_id", "log_date");

-- CreateIndex
CREATE INDEX "ix_expenses_user_id_updated_at" ON "expenses"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "ix_expenses_user_id_spent_on" ON "expenses"("user_id", "spent_on");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "fk_users_created_by" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "fk_users_updated_by" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "fk_users_deleted_by" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_authentications" ADD CONSTRAINT "fk_user_authentications_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_authentications" ADD CONSTRAINT "fk_user_authentications_created_by" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_authentications" ADD CONSTRAINT "fk_user_authentications_updated_by" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_authentications" ADD CONSTRAINT "fk_user_authentications_deleted_by" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "fk_refresh_tokens_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "fk_tasks_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "habits" ADD CONSTRAINT "fk_habits_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "habit_logs" ADD CONSTRAINT "fk_habit_logs_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "habit_logs" ADD CONSTRAINT "fk_habit_logs_habit_id" FOREIGN KEY ("habit_id") REFERENCES "habits"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "fk_expenses_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- Allowed values (kept in step with src/common/constants).
ALTER TABLE "users" ADD CONSTRAINT "ck_users_role" CHECK ("role" IN ('SUPER_ADMIN', 'USER'));
ALTER TABLE "user_authentications" ADD CONSTRAINT "ck_user_authentications_provider" CHECK ("provider" IN ('LOCAL', 'GOOGLE', 'MICROSOFT'));
ALTER TABLE "tasks" ADD CONSTRAINT "ck_tasks_status" CHECK ("status" IN ('TODO', 'IN_PROGRESS', 'DONE'));
ALTER TABLE "tasks" ADD CONSTRAINT "ck_tasks_priority" CHECK ("priority" IN ('LOW', 'MEDIUM', 'HIGH'));
ALTER TABLE "habits" ADD CONSTRAINT "ck_habits_frequency" CHECK ("frequency" IN ('DAILY', 'WEEKLY'));
ALTER TABLE "habits" ADD CONSTRAINT "ck_habits_target_per_period" CHECK ("target_per_period" BETWEEN 1 AND 100);
ALTER TABLE "habit_logs" ADD CONSTRAINT "ck_habit_logs_count" CHECK ("count" BETWEEN 0 AND 1000);
ALTER TABLE "expenses" ADD CONSTRAINT "ck_expenses_amount" CHECK ("amount" >= 0);
