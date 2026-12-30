import { z } from "zod";
import { positiveDecimalStringSchema } from "@/lib/validations/transaction.schema";

const BUDGET_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export const budgetMonthSchema = z
  .string()
  .trim()
  .regex(BUDGET_MONTH_REGEX, "Format bulan anggaran harus YYYY-MM (contoh: 2026-12).");

export const budgetAlertThresholdSchema = z.coerce
  .number()
  .int("Ambang peringatan harus berupa bilangan bulat.")
  .min(1, "Ambang peringatan minimal 1%.")
  .max(100, "Ambang peringatan maksimal 100%.");

export const createBudgetSchema = z.object({
  categoryId: z.string().trim().min(1, "Kategori pengeluaran wajib dipilih."),
  month: budgetMonthSchema,
  limitAmount: positiveDecimalStringSchema,
  alertThreshold: budgetAlertThresholdSchema.default(80),
});

export const updateBudgetSchema = z
  .object({
    limitAmount: positiveDecimalStringSchema.optional(),
    alertThreshold: budgetAlertThresholdSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu field harus diisi untuk memperbarui anggaran.",
  });

export const budgetFilterSchema = z.object({
  month: budgetMonthSchema.optional(),
});

export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;
export type BudgetFilterInput = z.infer<typeof budgetFilterSchema>;
