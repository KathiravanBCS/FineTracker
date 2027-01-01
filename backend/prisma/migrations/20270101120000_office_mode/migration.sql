-- Office mode: personal/office tasks, daily check-in/check-out and a daily work log (2027-01-01).
-- Only adds a column and tables: existing data is not changed. Existing tasks stay PERSONAL.
-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "workspace" VARCHAR(10) NOT NULL DEFAULT 'PERSONAL';

-- CreateTable
CREATE TABLE "attendance" (
    "id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "work_date" DATE NOT NULL,
    "status" VARCHAR(10) NOT NULL DEFAULT 'PRESENT',
    "check_in_at" TIMESTAMPTZ(3),
    "check_out_at" TIMESTAMPTZ(3),
    "note" VARCHAR(500),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "modified_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "pk_attendance" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_logs" (
    "id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "log_date" DATE NOT NULL,
    "content" VARCHAR(1000) NOT NULL,
    "task_id" UUID,
    "minutes" INTEGER,
    "source" VARCHAR(10) NOT NULL DEFAULT 'TYPED',
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "modified_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "pk_work_logs" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ix_attendance_user_id_updated_at" ON "attendance"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "ix_attendance_user_id_work_date" ON "attendance"("user_id", "work_date");

-- CreateIndex
CREATE INDEX "ix_work_logs_user_id_updated_at" ON "work_logs"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "ix_work_logs_user_id_log_date" ON "work_logs"("user_id", "log_date");

-- AddForeignKey
ALTER TABLE "attendance" ADD CONSTRAINT "fk_attendance_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "work_logs" ADD CONSTRAINT "fk_work_logs_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- Allowed values (kept in step with src/common/constants).
ALTER TABLE "tasks" ADD CONSTRAINT "ck_tasks_workspace" CHECK ("workspace" IN ('PERSONAL', 'OFFICE'));
ALTER TABLE "attendance" ADD CONSTRAINT "ck_attendance_status" CHECK ("status" IN ('PRESENT', 'WFH', 'LEAVE', 'HOLIDAY'));
ALTER TABLE "attendance" ADD CONSTRAINT "ck_attendance_times" CHECK ("check_out_at" IS NULL OR "check_in_at" IS NULL OR "check_out_at" >= "check_in_at");
ALTER TABLE "work_logs" ADD CONSTRAINT "ck_work_logs_minutes" CHECK ("minutes" IS NULL OR "minutes" BETWEEN 1 AND 1440);
ALTER TABLE "work_logs" ADD CONSTRAINT "ck_work_logs_source" CHECK ("source" IN ('TYPED', 'VOICE', 'TASK'));
