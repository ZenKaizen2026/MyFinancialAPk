import { z } from "zod";
import { decimalStringToCents } from "@/lib/money";

export const walletTypeSchema = z.enum([
  "CASH",
  "BANK",
  "EWALLET",
  "INVESTMENT",
  "CREDIT_DEBT",
  "OTHER",
]);

export const walletClassificationSchema = z.enum(["ASSET", "LIABILITY"]);
export const assetLiquiditySchema = z.enum(["CASH_LIQUID", "INVESTMENT_FIXED"]);

const DECIMAL_REGEX = /^-?\d+(?:\.\d{1,2})?$/;
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

/**
 * Nominal saldo awal dompet: string desimal valid >= 0 (maks 2 digit desimal).
 */
export const nonNegativeDecimalStringSchema = z
  .string()
  .trim()
  .regex(DECIMAL_REGEX, "Format nominal harus berupa angka desimal valid (maks. 2 digit desimal).")
  .refine((val) => decimalStringToCents(val) >= 0n, {
    message: "Saldo awal tidak boleh bernilai negatif.",
  });

export const createWalletSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Nama dompet wajib diisi.")
      .max(60, "Nama dompet maksimal 60 karakter."),
    type: walletTypeSchema.default("CASH"),
    classification: walletClassificationSchema.default("ASSET"),
    liquidityTier: assetLiquiditySchema.nullable().optional(),
    initialBalance: nonNegativeDecimalStringSchema.default("0.00"),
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
  })
  .superRefine((data, ctx) => {
    if (data.classification === "LIABILITY" && data.liquidityTier != null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["liquidityTier"],
        message: "Dompet bertipe Liabilitas tidak memiliki sub-kategori likuiditas aset.",
      });
    }
  });

export const updateWalletSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Nama dompet tidak boleh kosong.")
      .max(60, "Nama dompet maksimal 60 karakter.")
      .optional(),
    type: walletTypeSchema.optional(),
    classification: walletClassificationSchema.optional(),
    liquidityTier: assetLiquiditySchema.nullable().optional(),
    initialBalance: nonNegativeDecimalStringSchema.optional(),
    color: z
      .string()
      .trim()
      .regex(HEX_COLOR_REGEX, "Format warna harus hex 6 digit (mis. #2563EB).")
      .nullable()
      .optional(),
    icon: z.string().trim().max(50, "Nama ikon maksimal 50 karakter.").nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu field harus diisi untuk memperbarui dompet.",
  })
  .superRefine((data, ctx) => {
    if (data.classification === "LIABILITY" && data.liquidityTier != null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["liquidityTier"],
        message: "Dompet bertipe Liabilitas tidak memiliki sub-kategori likuiditas aset.",
      });
    }
  });

export type WalletTypeValue = z.infer<typeof walletTypeSchema>;
export type WalletClassificationValue = z.infer<typeof walletClassificationSchema>;
export type AssetLiquidityValue = z.infer<typeof assetLiquiditySchema>;
export type CreateWalletInput = z.infer<typeof createWalletSchema>;
export type UpdateWalletInput = z.infer<typeof updateWalletSchema>;
