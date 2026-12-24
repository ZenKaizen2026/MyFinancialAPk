import { PrismaClient, TransactionType } from "@prisma/client";

const prisma = new PrismaClient();

export const DEFAULT_CATEGORIES: Array<{
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
}> = [
  { name: "Gaji", type: TransactionType.INCOME, icon: "cat-salary", color: "#2C7F75" },
  { name: "Bonus & Lainnya", type: TransactionType.INCOME, icon: "cat-salary", color: "#1EB67E" },
  { name: "Makanan & Minuman", type: TransactionType.EXPENSE, icon: "cat-food", color: "#E5484D" },
  { name: "Transportasi", type: TransactionType.EXPENSE, icon: "cat-transport", color: "#F59E0B" },
  { name: "Tagihan & Utilitas", type: TransactionType.EXPENSE, icon: "cat-bills", color: "#6366F1" },
  { name: "Belanja", type: TransactionType.EXPENSE, icon: "cat-shopping", color: "#E0B422" },
  { name: "Kesehatan", type: TransactionType.EXPENSE, icon: "cat-health", color: "#EC4899" },
];

async function main() {
  const users = await prisma.user.findMany({ select: { id: true } });
  if (users.length === 0) {
    console.log("Belum ada pengguna di database. Kategori bawaan akan dibuat otomatis saat registrasi.");
    return;
  }

  for (const user of users) {
    for (const cat of DEFAULT_CATEGORIES) {
      await prisma.category.upsert({
        where: {
          userId_name_type: {
            userId: user.id,
            name: cat.name,
            type: cat.type,
          },
        },
        update: {},
        create: {
          userId: user.id,
          name: cat.name,
          type: cat.type,
          icon: cat.icon,
          color: cat.color,
          isDefault: true,
        },
      });
    }
  }

  console.log(`Seed selesai untuk ${users.length} pengguna.`);
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
