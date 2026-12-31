import { z } from "zod";
import { decimalStringToCents } from "@/lib/money";

const DECIMAL_REGEX = /^\d+(?:\.\d{1,2})?$/;

export function isPositiveDecimalString(value: string): boolean {
  if (!DECIMAL_REGEX.test(value.trim())) return false;
  try {
    return decimalStringToCents(value.trim()) > 0n;
  } catch {
    return false;
  }
}

export function isNonNegativeDecimalString(value: string): boolean {
  if (!DECIMAL_REGEX.test(value.trim())) return false;
  try {
    return decimalStringToCents(value.trim()) >= 0n;
  } catch {
    return false;
  }
}

export const transactionFormSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE"]),
  amount: z
    .string()
    .min(1, "Nominal wajib diisi.")
    .refine(isPositiveDecimalString, "Nominal transaksi harus lebih besar dari Rp 0."),
  walletId: z.string().min(1, "Pilih dompet terlebih dahulu."),
  categoryId: z.string().min(1, "Pilih kategori terlebih dahulu."),
  date: z.string().min(1, "Tanggal transaksi wajib diisi."),
  note: z
    .string()
    .max(255, "Catatan maksimal 255 karakter.")
    .optional()
    .or(z.literal("")),
});

export type TransactionFormValues = z.infer<typeof transactionFormSchema>;

export const transferFormSchema = z
  .object({
    fromWalletId: z.string().min(1, "Pilih dompet asal terlebih dahulu."),
    toWalletId: z.string().min(1, "Pilih dompet tujuan terlebih dahulu."),
    amount: z
      .string()
      .min(1, "Nominal transfer wajib diisi.")
      .refine(isPositiveDecimalString, "Nominal transfer harus lebih besar dari Rp 0."),
    adminFee: z
      .string()
      .optional()
      .or(z.literal(""))
      .refine(
        (val) => !val || isNonNegativeDecimalString(val),
        "Biaya admin tidak boleh bernilai negatif."
      ),
    date: z.string().min(1, "Tanggal transfer wajib diisi."),
    note: z
      .string()
      .max(255, "Catatan maksimal 255 karakter.")
      .optional()
      .or(z.literal("")),
  })
  .refine((data) => data.fromWalletId !== data.toWalletId, {
    message: "Dompet tujuan harus berbeda dengan dompet asal.",
    path: ["toWalletId"],
  });

export type TransferFormValues = z.infer<typeof transferFormSchema>;

export const codSettlementFormSchema = z
  .object({
    fromWalletId: z.string().min(1, "Pilih dompet terpotong terlebih dahulu."),
    toWalletId: z.string().min(1, "Pilih dompet penerima terlebih dahulu."),
    deductedAmount: z
      .string()
      .min(1, "Saldo terpotong wajib diisi.")
      .refine(isPositiveDecimalString, "Saldo terpotong harus lebih besar dari Rp 0."),
    cashReceived: z
      .string()
      .min(1, "Total tunai diterima wajib diisi.")
      .refine(isPositiveDecimalString, "Total tunai diterima harus lebih besar dari Rp 0."),
    incomeCategoryId: z.string().optional().or(z.literal("")),
    date: z.string().min(1, "Tanggal transaksi wajib diisi."),
    note: z
      .string()
      .max(255, "Catatan maksimal 255 karakter.")
      .optional()
      .or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.fromWalletId && data.toWalletId && data.fromWalletId === data.toWalletId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["toWalletId"],
        message: "Dompet penerima harus berbeda dengan dompet terpotong.",
      });
    }

    if (
      isPositiveDecimalString(data.deductedAmount) &&
      isPositiveDecimalString(data.cashReceived)
    ) {
      const deducted = decimalStringToCents(data.deductedAmount.trim());
      const received = decimalStringToCents(data.cashReceived.trim());
      if (received < deducted) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["cashReceived"],
          message: "Total tunai diterima minimal sama dengan saldo terpotong.",
        });
      }
      if (received > deducted && !data.incomeCategoryId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["incomeCategoryId"],
          message: "Pilih kategori pendapatan untuk selisih COD.",
        });
      }
    }
  });

export type CodSettlementFormValues = z.infer<typeof codSettlementFormSchema>;

export const walletFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Nama dompet wajib diisi.")
      .max(60, "Nama dompet maksimal 60 karakter."),
    type: z.enum(["CASH", "BANK", "EWALLET", "INVESTMENT", "CREDIT_DEBT", "OTHER"]),
    initialBalance: z
      .string()
      .min(1, "Saldo awal wajib diisi.")
      .refine(isNonNegativeDecimalString, "Saldo awal tidak boleh bernilai negatif."),
    allowNegative: z.boolean().optional(),
    negativeLimit: z.string().optional().or(z.literal("")),
    icon: z
      .enum([
        "nav-wallets",
        "wallet-bank",
        "wallet-ewallet",
        "wallet-shopeepay",
        "wallet-gopay",
      ])
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.allowNegative && data.negativeLimit && data.negativeLimit.trim() !== "") {
      if (!isPositiveDecimalString(data.negativeLimit)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["negativeLimit"],
          message: "Batas saldo minus harus lebih besar dari Rp 0.",
        });
      }
    }
  });

export type WalletFormValues = z.infer<typeof walletFormSchema>;

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama kategori wajib diisi.")
    .max(50, "Nama kategori maksimal 50 karakter."),
  type: z.enum(["INCOME", "EXPENSE"]),
  icon: z
    .enum([
      "cat-salary",
      "cat-food",
      "cat-transport",
      "cat-bills",
      "cat-shopping",
      "cat-health",
      "nav-expenses",
    ])
    .optional(),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const loginFormSchema = z.object({
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(8, "Password minimal 8 karakter."),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const registerFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nama lengkap minimal 2 karakter.")
      .max(80, "Nama lengkap maksimal 80 karakter."),
    email: z.string().trim().email("Format email tidak valid."),
    password: z
      .string()
      .min(8, "Password minimal 8 karakter.")
      .regex(/[A-Z]/, "Gunakan minimal 1 huruf kapital.")
      .regex(/[0-9]/, "Gunakan minimal 1 angka."),
    confirmPassword: z
      .string()
      .min(1, "Konfirmasi password wajib diisi."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok.",
    path: ["confirmPassword"],
  });

export type RegisterFormValues = z.infer<typeof registerFormSchema>;
