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

export const walletFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama dompet wajib diisi.")
    .max(60, "Nama dompet maksimal 60 karakter."),
  type: z.enum(["CASH", "BANK", "EWALLET", "OTHER"]),
  initialBalance: z
    .string()
    .min(1, "Saldo awal wajib diisi.")
    .refine(isNonNegativeDecimalString, "Saldo awal tidak boleh bernilai negatif."),
  icon: z
    .enum([
      "nav-wallets",
      "wallet-bank",
      "wallet-ewallet",
      "wallet-shopeepay",
      "wallet-gopay",
    ])
    .optional(),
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
