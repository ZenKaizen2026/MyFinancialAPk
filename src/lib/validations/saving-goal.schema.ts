import { z } from "zod";
import { positiveDecimalStringSchema } from "@/lib/validations/transaction.schema";
import { walletTypeSchema } from "@/lib/validations/wallet.schema";

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

const optionalDeadlineSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Format tanggal target tidak valid.",
  })
  .nullable()
  .optional();

export const savingGoalNewWalletSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama dompet tabungan wajib diisi.")
    .max(60, "Nama dompet maksimal 60 karakter."),
  type: walletTypeSchema
    .refine((t) => t !== "CREDIT_DEBT", {
      message: "Dompet tabungan harus bertipe Aset, bukan Kredit/Utang.",
    })
    .default("BANK"),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .length(3, "Kode mata uang harus 3 huruf (mis. IDR).")
    .default("IDR"),
  color: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, "Format warna harus hex 6 digit (mis. #2563EB).")
    .nullable()
    .optional(),
  icon: z.string().trim().max(50, "Nama ikon maksimal 50 karakter.").nullable().optional(),
});

/**
 * Skema pembuatan SavingGoal (Opsi A — Dedicated Wallet):
 * Mendukung menghubungkan ke dompet ASSET eksisting (`walletId`)
 * ATAU membuat dompet ASSET baru (`newWallet`) dengan saldo awal 0 & liquidityTier CASH_LIQUID.
 */
export const createSavingGoalSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Nama target tabungan wajib diisi.")
      .max(80, "Nama target tabungan maksimal 80 karakter."),
    targetAmount: positiveDecimalStringSchema,
    deadline: optionalDeadlineSchema,
    walletId: z.string().trim().min(1, "ID dompet tidak valid.").optional(),
    newWallet: savingGoalNewWalletSchema.optional(),
    color: z
      .string()
      .trim()
      .regex(HEX_COLOR_REGEX, "Format warna harus hex 6 digit (mis. #2563EB).")
      .nullable()
      .optional(),
    icon: z.string().trim().max(50, "Nama ikon maksimal 50 karakter.").nullable().optional(),
  })
  .superRefine((data, ctx) => {
    const hasExisting = Boolean(data.walletId);
    const hasNew = Boolean(data.newWallet);

    if (!hasExisting && !hasNew) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["walletId"],
        message: "Pilih dompet ASSET yang sudah ada atau isi data dompet baru.",
      });
    }

    if (hasExisting && hasNew) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["newWallet"],
        message: "Pilih salah satu: dompet yang sudah ada atau buat dompet baru.",
      });
    }
  });

export const updateSavingGoalSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Nama target tabungan tidak boleh kosong.")
      .max(80, "Nama target tabungan maksimal 80 karakter.")
      .optional(),
    targetAmount: positiveDecimalStringSchema.optional(),
    deadline: optionalDeadlineSchema,
    color: z
      .string()
      .trim()
      .regex(HEX_COLOR_REGEX, "Format warna harus hex 6 digit (mis. #2563EB).")
      .nullable()
      .optional(),
    icon: z.string().trim().max(50, "Nama ikon maksimal 50 karakter.").nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu field harus diisi untuk memperbarui target tabungan.",
  });

export type CreateSavingGoalInput = z.infer<typeof createSavingGoalSchema>;
export type UpdateSavingGoalInput = z.infer<typeof updateSavingGoalSchema>;
