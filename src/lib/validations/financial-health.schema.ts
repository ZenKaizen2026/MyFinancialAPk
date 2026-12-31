import { z } from "zod";
import { budgetMonthSchema } from "@/lib/validations/budget.schema";

export const financialProfileSchema = z.enum(["SINGLE", "FAMILY_OR_FREELANCER"]);

export const financialHealthQuerySchema = z.object({
  month: budgetMonthSchema.optional(),
  profile: financialProfileSchema.default("SINGLE"),
  annualInflationRate: z.coerce
    .number()
    .min(0, "Asumsi inflasi tidak boleh negatif.")
    .max(0.5, "Asumsi inflasi maksimal 50% per tahun.")
    .default(0.04),
  annualReturnRate: z.coerce
    .number()
    .min(0, "Asumsi imbal hasil tidak boleh negatif.")
    .max(0.5, "Asumsi imbal hasil maksimal 50% per tahun.")
    .default(0),
});

export type FinancialHealthQueryInput = z.infer<typeof financialHealthQuerySchema>;
