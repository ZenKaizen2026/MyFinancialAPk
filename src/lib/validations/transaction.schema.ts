import { z } from "zod";
import { decimalStringToCents } from "@/lib/money";
import { nonNegativeDecimalStringSchema } from "@/lib/validations/wallet.schema";

export const fullTransactionTypeSchema = z.enum(["INCOME", "EXPENSE", "TRANSFER"]);

const POSITIVE_DECIMAL_REGEX = /^\d+(?:\.\d{1,2})?$/;
const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Nominal transaksi wajib berupa string desimal positif (> 0), mis. "150000.00".
 */
export const positiveDecimalStringSchema = z
  .string()
  .trim()
  .regex(
    POSITIVE_DECIMAL_REGEX,
    "Format nominal harus berupa string desimal positif valid (mis. 150000.00).",
  )
  .refine((val) => decimalStringToCents(val) > 0n, {
    message: "Nominal transaksi harus lebih besar dari 0.",
  });

const dateInputSchema = z
  .string()
  .trim()
  .min(1, "Tanggal transaksi wajib diisi.")
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Format tanggal tidak valid.",
  });

export const createTransactionSchema = z
  .object({
    walletId: z.string().trim().min(1, "Dompet wajib dipilih."),
    toWalletId: z.string().trim().min(1, "Dompet tujuan tidak valid.").nullable().optional(),
    categoryId: z.string().trim().min(1, "Kategori tidak valid.").nullable().optional(),
    type: fullTransactionTypeSchema,
    amount: positiveDecimalStringSchema,
    date: dateInputSchema,
    note: z.string().trim().max(255, "Catatan maksimal 255 karakter.").nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === "TRANSFER") {
      if (!data.toWalletId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["toWalletId"],
          message: "Dompet tujuan wajib dipilih untuk transaksi transfer.",
        });
      } else if (data.toWalletId === data.walletId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["toWalletId"],
          message: "Dompet tujuan harus berbeda dengan dompet asal.",
        });
      }
      if (data.categoryId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["categoryId"],
          message: "Transaksi transfer tidak menggunakan kategori.",
        });
      }
    } else {
      if (!data.categoryId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["categoryId"],
          message: "Kategori wajib dipilih.",
        });
      }
      if (data.toWalletId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["toWalletId"],
          message: "Dompet tujuan hanya berlaku untuk transaksi transfer.",
        });
      }
    }
  });

export const updateTransactionSchema = z
  .object({
    walletId: z.string().trim().min(1, "Dompet tidak valid.").optional(),
    toWalletId: z.string().trim().min(1, "Dompet tujuan tidak valid.").nullable().optional(),
    categoryId: z.string().trim().min(1, "Kategori tidak valid.").nullable().optional(),
    type: fullTransactionTypeSchema.optional(),
    amount: positiveDecimalStringSchema.optional(),
    date: dateInputSchema.optional(),
    note: z.string().trim().max(255, "Catatan maksimal 255 karakter.").nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu field harus diisi untuk memperbarui transaksi.",
  })
  .superRefine((data, ctx) => {
    if (data.walletId && data.toWalletId && data.walletId === data.toWalletId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["toWalletId"],
        message: "Dompet tujuan harus berbeda dengan dompet asal.",
      });
    }
  });

const filterDateSchema = z
  .string()
  .trim()
  .refine((val) => ISO_DATE_ONLY_REGEX.test(val) || !Number.isNaN(Date.parse(val)), {
    message: "Format tanggal filter tidak valid (gunakan YYYY-MM-DD atau ISO 8601).",
  });

const filterNonNegativeAmountSchema = z
  .string()
  .trim()
  .regex(
    POSITIVE_DECIMAL_REGEX,
    "Format nominal filter harus berupa angka desimal non-negatif valid (mis. 50000.00).",
  )
  .refine((val) => decimalStringToCents(val) >= 0n, {
    message: "Nominal filter tidak boleh bernilai negatif.",
  });

/**
 * Menerima daftar ID baik sebagai string dipisahkan koma ("w1,w2")
 * maupun array string (["w1", "w2"]) lalu menormalkannya menjadi array unik (maks. 20 item).
 */
const idListFilterSchema = z
  .union([z.string(), z.array(z.string())])
  .transform((val) => {
    const rawItems = Array.isArray(val) ? val : val.split(",");
    return Array.from(
      new Set(
        rawItems
          .flatMap((item) => item.split(","))
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      ),
    );
  })
  .refine((items) => items.length <= 20, {
    message: "Maksimal 20 ID filter yang diperbolehkan dalam satu permintaan.",
  });

export const transactionSortBySchema = z.enum(["date", "amount", "createdAt"]);
export const sortOrderSchema = z.enum(["asc", "desc"]);

export const transactionFilterSchema = z
  .object({
    from: filterDateSchema.optional(),
    to: filterDateSchema.optional(),
    startDate: filterDateSchema.optional(),
    endDate: filterDateSchema.optional(),
    walletId: z.string().trim().min(1).optional(),
    walletIds: idListFilterSchema.optional(),
    categoryId: z.string().trim().min(1).optional(),
    categoryIds: idListFilterSchema.optional(),
    type: fullTransactionTypeSchema.optional(),
    minAmount: filterNonNegativeAmountSchema.optional(),
    maxAmount: filterNonNegativeAmountSchema.optional(),
    search: z.string().trim().max(100).optional(),
    sortBy: transactionSortBySchema.default("date"),
    sortOrder: sortOrderSchema.default("desc"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .superRefine((data, ctx) => {
    const startRaw = data.from ?? data.startDate;
    const endRaw = data.to ?? data.endDate;

    if (startRaw && endRaw) {
      const startMs = Date.parse(
        ISO_DATE_ONLY_REGEX.test(startRaw) ? `${startRaw}T00:00:00.000Z` : startRaw,
      );
      const endMs = Date.parse(
        ISO_DATE_ONLY_REGEX.test(endRaw) ? `${endRaw}T23:59:59.999Z` : endRaw,
      );
      if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && startMs > endMs) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["to"],
          message: "Tanggal mulai tidak boleh lebih besar dari tanggal akhir.",
        });
      }
    }

    if (data.minAmount && data.maxAmount) {
      if (decimalStringToCents(data.minAmount) > decimalStringToCents(data.maxAmount)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["maxAmount"],
          message: "Nominal minimum tidak boleh lebih besar dari nominal maksimum.",
        });
      }
    }
  });

export const dashboardMonthSchema = z
  .string()
  .trim()
  .regex(MONTH_REGEX, "Format bulan harus YYYY-MM (contoh: 2026-12).")
  .optional();

export const createTransferSchema = z
  .object({
    fromWalletId: z.string().trim().min(1, "Dompet asal wajib dipilih."),
    toWalletId: z.string().trim().min(1, "Dompet tujuan wajib dipilih."),
    amount: positiveDecimalStringSchema,
    adminFee: nonNegativeDecimalStringSchema.default("0.00"),
    adminFeeCategoryId: z.string().trim().min(1).nullable().optional(),
    date: dateInputSchema,
    note: z.string().trim().max(255, "Catatan maksimal 255 karakter.").nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.fromWalletId === data.toWalletId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["toWalletId"],
        message: "Dompet tujuan harus berbeda dengan dompet asal.",
      });
    }
  });

export const createCodSettlementSchema = z
  .object({
    fromWalletId: z.string().trim().min(1, "Dompet terpotong (asal) wajib dipilih."),
    toWalletId: z.string().trim().min(1, "Dompet penerima (tujuan) wajib dipilih."),
    deductedAmount: positiveDecimalStringSchema,
    cashReceived: positiveDecimalStringSchema,
    incomeCategoryId: z.string().trim().min(1).nullable().optional(),
    date: dateInputSchema,
    note: z.string().trim().max(255, "Catatan maksimal 255 karakter.").nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.fromWalletId === data.toWalletId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["toWalletId"],
        message: "Dompet penerima harus berbeda dengan dompet terpotong.",
      });
    }

    const deductedCents = decimalStringToCents(data.deductedAmount);
    const receivedCents = decimalStringToCents(data.cashReceived);

    if (receivedCents < deductedCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["cashReceived"],
        message: "Total tunai diterima tidak boleh lebih kecil dari saldo terpotong.",
      });
    }

    if (receivedCents > deductedCents && !data.incomeCategoryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["incomeCategoryId"],
        message: "Pilih kategori pendapatan untuk selisih pendapatan COD.",
      });
    }
  });

export type FullTransactionTypeValue = z.infer<typeof fullTransactionTypeSchema>;
export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
export type TransactionFilterInput = z.infer<typeof transactionFilterSchema>;
export type CreateTransferInput = z.infer<typeof createTransferSchema>;
export type CreateCodSettlementInput = z.infer<typeof createCodSettlementSchema>;
