import { TransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface DefaultCategorySeed {
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
}

export const DEFAULT_CATEGORIES: readonly DefaultCategorySeed[] = [
  { name: "Gaji", type: TransactionType.INCOME, icon: "cat-salary", color: "#2C7F75" },
  { name: "Bonus & Lainnya", type: TransactionType.INCOME, icon: "cat-salary", color: "#1EB67E" },
  { name: "Makanan & Minuman", type: TransactionType.EXPENSE, icon: "cat-food", color: "#E5484D" },
  { name: "Transportasi", type: TransactionType.EXPENSE, icon: "cat-transport", color: "#F59E0B" },
  { name: "Tagihan & Utilitas", type: TransactionType.EXPENSE, icon: "cat-bills", color: "#6366F1" },
  { name: "Belanja", type: TransactionType.EXPENSE, icon: "cat-shopping", color: "#E0B422" },
  { name: "Kesehatan", type: TransactionType.EXPENSE, icon: "cat-health", color: "#EC4899" },
];

/**
 * Memastikan setiap pengguna baru otomatis memiliki 7 kategori bawaan Indonesia.
 * Menggunakan skipDuplicates agar idempoten jika dipanggil lebih dari sekali.
 */
export async function ensureDefaultCategories(userId: string): Promise<void> {
  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((cat) => ({
      userId,
      name: cat.name,
      type: cat.type,
      icon: cat.icon,
      color: cat.color,
      isDefault: true,
    })),
    skipDuplicates: true,
  });
}
