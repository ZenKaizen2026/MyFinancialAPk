import { z } from "zod";

export const transactionTypeSchema = z.enum(["INCOME", "EXPENSE"]);

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama kategori wajib diisi.")
    .max(50, "Nama kategori maksimal 50 karakter."),
  type: transactionTypeSchema,
  icon: z.string().trim().max(50, "Nama ikon maksimal 50 karakter.").nullable().optional(),
  color: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, "Format warna harus hex 6 digit (mis. #F97316).")
    .nullable()
    .optional(),
});

export const updateCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Nama kategori tidak boleh kosong.")
      .max(50, "Nama kategori maksimal 50 karakter.")
      .optional(),
    icon: z.string().trim().max(50, "Nama ikon maksimal 50 karakter.").nullable().optional(),
    color: z
      .string()
      .trim()
      .regex(HEX_COLOR_REGEX, "Format warna harus hex 6 digit (mis. #F97316).")
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu field harus diisi untuk memperbarui kategori.",
  });

export type TransactionTypeValue = z.infer<typeof transactionTypeSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
