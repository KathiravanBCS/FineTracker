-- FineTracker: money, loans, EMIs, people and budgets.
-- Paste all of this into Neon's SQL editor and run it once. It only adds columns and tables.
BEGIN;
-- AlterTable
ALTER TABLE "expenses" ADD COLUMN     "kind" VARCHAR(10) NOT NULL DEFAULT 'EXPENSE';

-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "category" VARCHAR(20),
ADD COLUMN     "due_time" VARCHAR(5);

-- CreateTable
CREATE TABLE "budgets" (
    "id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "category" VARCHAR(50) NOT NULL,
    "monthly_limit" DECIMAL(12,2) NOT NULL,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "modified_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "pk_budgets" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "loans" (
    "id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "direction" VARCHAR(10) NOT NULL DEFAULT 'BORROWED',
    "name" VARCHAR(120) NOT NULL,
    "lender" VARCHAR(120),
    "loan_type" VARCHAR(20) NOT NULL DEFAULT 'PERSONAL',
    "principal" DECIMAL(14,2) NOT NULL,
    "interest_rate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "tenure_months" INTEGER NOT NULL,
    "emi_amount" DECIMAL(12,2) NOT NULL,
    "emi_day" SMALLINT NOT NULL DEFAULT 1,
    "start_date" DATE NOT NULL,
    "status" VARCHAR(10) NOT NULL DEFAULT 'ACTIVE',
    "note" VARCHAR(500),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "modified_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "pk_loans" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "loan_payments" (
    "id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "loan_id" UUID NOT NULL,
    "expense_id" UUID,
    "kind" VARCHAR(12) NOT NULL DEFAULT 'EMI',
    "paid_on" DATE NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "principal_part" DECIMAL(12,2),
    "interest_part" DECIMAL(12,2),
    "note" VARCHAR(500),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "modified_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "pk_loan_payments" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "people" (
    "id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "phone" VARCHAR(20),
    "note" VARCHAR(500),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "modified_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "pk_people" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "person_entries" (
    "id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "person_id" UUID NOT NULL,
    "direction" VARCHAR(4) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "entry_date" DATE NOT NULL,
    "due_date" DATE,
    "payment_method" VARCHAR(20),
    "note" VARCHAR(500),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "modified_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "pk_person_entries" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ix_budgets_user_id_updated_at" ON "budgets"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "ix_loans_user_id_updated_at" ON "loans"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "ix_loan_payments_user_id_updated_at" ON "loan_payments"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "ix_loan_payments_loan_id_paid_on" ON "loan_payments"("loan_id", "paid_on");

-- CreateIndex
CREATE INDEX "ix_people_user_id_updated_at" ON "people"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "ix_person_entries_user_id_updated_at" ON "person_entries"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "ix_person_entries_person_id_entry_date" ON "person_entries"("person_id", "entry_date");

-- AddForeignKey
ALTER TABLE "budgets" ADD CONSTRAINT "fk_budgets_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "loans" ADD CONSTRAINT "fk_loans_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "loan_payments" ADD CONSTRAINT "fk_loan_payments_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "loan_payments" ADD CONSTRAINT "fk_loan_payments_loan_id" FOREIGN KEY ("loan_id") REFERENCES "loans"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "loan_payments" ADD CONSTRAINT "fk_loan_payments_expense_id" FOREIGN KEY ("expense_id") REFERENCES "expenses"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "people" ADD CONSTRAINT "fk_people_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "person_entries" ADD CONSTRAINT "fk_person_entries_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "person_entries" ADD CONSTRAINT "fk_person_entries_person_id" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;


-- Allowed values (kept in step with src/common/constants).
ALTER TABLE "expenses" ADD CONSTRAINT "ck_expenses_kind" CHECK ("kind" IN ('EXPENSE', 'INCOME'));
ALTER TABLE "tasks" ADD CONSTRAINT "ck_tasks_category" CHECK ("category" IN ('PERSONAL', 'HOME', 'WORK', 'MONEY'));
ALTER TABLE "tasks" ADD CONSTRAINT "ck_tasks_due_time" CHECK ("due_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
ALTER TABLE "budgets" ADD CONSTRAINT "ck_budgets_monthly_limit" CHECK ("monthly_limit" > 0);
ALTER TABLE "loans" ADD CONSTRAINT "ck_loans_direction" CHECK ("direction" IN ('BORROWED', 'LENT'));
ALTER TABLE "loans" ADD CONSTRAINT "ck_loans_loan_type" CHECK ("loan_type" IN ('HOME', 'VEHICLE', 'PERSONAL', 'GOLD', 'EDUCATION', 'CARD', 'OTHER'));
ALTER TABLE "loans" ADD CONSTRAINT "ck_loans_status" CHECK ("status" IN ('ACTIVE', 'CLOSED'));
ALTER TABLE "loans" ADD CONSTRAINT "ck_loans_principal" CHECK ("principal" > 0);
ALTER TABLE "loans" ADD CONSTRAINT "ck_loans_interest_rate" CHECK ("interest_rate" BETWEEN 0 AND 100);
ALTER TABLE "loans" ADD CONSTRAINT "ck_loans_tenure_months" CHECK ("tenure_months" BETWEEN 1 AND 600);
ALTER TABLE "loans" ADD CONSTRAINT "ck_loans_emi_amount" CHECK ("emi_amount" >= 0);
ALTER TABLE "loans" ADD CONSTRAINT "ck_loans_emi_day" CHECK ("emi_day" BETWEEN 1 AND 31);
ALTER TABLE "loan_payments" ADD CONSTRAINT "ck_loan_payments_kind" CHECK ("kind" IN ('EMI', 'PREPAYMENT'));
ALTER TABLE "loan_payments" ADD CONSTRAINT "ck_loan_payments_amount" CHECK ("amount" > 0);
ALTER TABLE "person_entries" ADD CONSTRAINT "ck_person_entries_direction" CHECK ("direction" IN ('GAVE', 'GOT'));
ALTER TABLE "person_entries" ADD CONSTRAINT "ck_person_entries_amount" CHECK ("amount" > 0);
COMMIT;
