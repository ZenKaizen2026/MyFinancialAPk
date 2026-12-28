import {
  centsToDecimalString,
  decimalStringToCents,
  subtractDecimalStrings,
  sumDecimalStrings,
} from "@/lib/money";
import type {
  Category,
  DailyCashFlowPoint,
  DashboardSummary,
  ExpenseByCategoryItem,
  MonthlyCashFlowItem,
  Transaction,
  User,
  Wallet,
} from "@/lib/types";

export const MOCK_USER: User = {
  id: "clxuser001",
  name: "Rifky Pratama",
  email: "rifky@myfinancial.id",
  createdAt: "2026-08-01T08:00:00.000Z",
};

export const INITIAL_MOCK_WALLETS: Wallet[] = [
  {
    id: "clxwallet001",
    name: "BCA Utama",
    type: "BANK",
    initialBalance: "14500000.00",
    currentBalance: "19850000.00",
    currency: "IDR",
    color: "var(--chart-1)",
    icon: "wallet-bank",
    createdAt: "2026-08-01T08:05:00.000Z",
  },
  {
    id: "clxwallet002",
    name: "GoPay Harian",
    type: "EWALLET",
    initialBalance: "1800000.00",
    currentBalance: "2450000.00",
    currency: "IDR",
    color: "var(--chart-2)",
    icon: "wallet-ewallet",
    createdAt: "2026-08-01T08:10:00.000Z",
  },
  {
    id: "clxwallet003",
    name: "Dompet Tunai",
    type: "CASH",
    initialBalance: "1200000.00",
    currentBalance: "1350000.00",
    currency: "IDR",
    color: "var(--chart-4)",
    icon: "nav-wallets",
    createdAt: "2026-08-01T08:15:00.000Z",
  },
  {
    id: "clxwallet004",
    name: "Dana Darurat",
    type: "BANK",
    initialBalance: "4750000.00",
    currentBalance: "4750000.00",
    currency: "IDR",
    color: "var(--chart-5)",
    icon: "wallet-bank",
    createdAt: "2026-09-10T09:00:00.000Z",
  },
];

export const INITIAL_MOCK_CATEGORIES: Category[] = [
  {
    id: "clxcat001",
    name: "Gaji Bulanan",
    type: "INCOME",
    icon: "cat-salary",
    color: "var(--chart-1)",
    isDefault: true,
  },
  {
    id: "clxcat002",
    name: "Freelance & Proyek",
    type: "INCOME",
    icon: "cat-salary",
    color: "var(--chart-2)",
    isDefault: true,
  },
  {
    id: "clxcat003",
    name: "Makanan & Minuman",
    type: "EXPENSE",
    icon: "cat-food",
    color: "var(--chart-1)",
    isDefault: true,
  },
  {
    id: "clxcat004",
    name: "Transportasi",
    type: "EXPENSE",
    icon: "cat-transport",
    color: "var(--chart-2)",
    isDefault: true,
  },
  {
    id: "clxcat005",
    name: "Tagihan & Utilitas",
    type: "EXPENSE",
    icon: "cat-bills",
    color: "var(--chart-3)",
    isDefault: true,
  },
  {
    id: "clxcat006",
    name: "Belanja Kebutuhan",
    type: "EXPENSE",
    icon: "cat-shopping",
    color: "var(--chart-4)",
    isDefault: true,
  },
  {
    id: "clxcat007",
    name: "Kesehatan",
    type: "EXPENSE",
    icon: "cat-health",
    color: "var(--chart-5)",
    isDefault: true,
  },
];

export const INITIAL_MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: "clxtx001",
    walletId: "clxwallet001",
    walletName: "BCA Utama",
    categoryId: "clxcat001",
    categoryName: "Gaji Bulanan",
    type: "INCOME",
    amount: "9500000.00",
    date: "2026-12-01T09:00:00.000Z",
    note: "Gaji bulan Desember",
    createdAt: "2026-12-01T09:00:00.000Z",
  },
  {
    id: "clxtx002",
    walletId: "clxwallet001",
    walletName: "BCA Utama",
    categoryId: "clxcat005",
    categoryName: "Tagihan & Utilitas",
    type: "EXPENSE",
    amount: "1450000.00",
    date: "2026-12-03T10:15:00.000Z",
    note: "Listrik PLN, internet fiber & air",
    createdAt: "2026-12-03T10:15:00.000Z",
  },
  {
    id: "clxtx003",
    walletId: "clxwallet002",
    walletName: "GoPay Harian",
    categoryId: "clxcat003",
    categoryName: "Makanan & Minuman",
    type: "EXPENSE",
    amount: "325000.00",
    date: "2026-12-05T12:30:00.000Z",
    note: "Makan siang tim & kopi susu",
    createdAt: "2026-12-05T12:30:00.000Z",
  },
  {
    id: "clxtx004",
    walletId: "clxwallet002",
    walletName: "GoPay Harian",
    categoryId: "clxcat004",
    categoryName: "Transportasi",
    type: "EXPENSE",
    amount: "215000.00",
    date: "2026-12-07T08:40:00.000Z",
    note: "Top-up kartu MRT & GoRide mingguan",
    createdAt: "2026-12-07T08:40:00.000Z",
  },
  {
    id: "clxtx005",
    walletId: "clxwallet001",
    walletName: "BCA Utama",
    categoryId: "clxcat002",
    categoryName: "Freelance & Proyek",
    type: "INCOME",
    amount: "3250000.00",
    date: "2026-12-10T16:20:00.000Z",
    note: "Desain UI landing page klien",
    createdAt: "2026-12-10T16:20:00.000Z",
  },
  {
    id: "clxtx006",
    walletId: "clxwallet001",
    walletName: "BCA Utama",
    categoryId: "clxcat006",
    categoryName: "Belanja Kebutuhan",
    type: "EXPENSE",
    amount: "980000.00",
    date: "2026-12-12T19:10:00.000Z",
    note: "Belanja bulanan supermarket",
    createdAt: "2026-12-12T19:10:00.000Z",
  },
  {
    id: "clxtx007",
    walletId: "clxwallet003",
    walletName: "Dompet Tunai",
    categoryId: "clxcat003",
    categoryName: "Makanan & Minuman",
    type: "EXPENSE",
    amount: "460000.00",
    date: "2026-12-14T13:05:00.000Z",
    note: "Makan malam keluarga akhir pekan",
    createdAt: "2026-12-14T13:05:00.000Z",
  },
  {
    id: "clxtx008",
    walletId: "clxwallet002",
    walletName: "GoPay Harian",
    categoryId: "clxcat007",
    categoryName: "Kesehatan",
    type: "EXPENSE",
    amount: "385000.00",
    date: "2026-12-16T15:45:00.000Z",
    note: "Vitamin rutin & cek kesehatan",
    createdAt: "2026-12-16T15:45:00.000Z",
  },
  {
    id: "clxtx009",
    walletId: "clxwallet003",
    walletName: "Dompet Tunai",
    categoryId: "clxcat004",
    categoryName: "Transportasi",
    type: "EXPENSE",
    amount: "340000.00",
    date: "2026-12-18T17:30:00.000Z",
    note: "Isi bensin & parkir bulanan",
    createdAt: "2026-12-18T17:30:00.000Z",
  },
  {
    id: "clxtx010",
    walletId: "clxwallet002",
    walletName: "GoPay Harian",
    categoryId: "clxcat003",
    categoryName: "Makanan & Minuman",
    type: "EXPENSE",
    amount: "690000.00",
    date: "2026-12-20T12:15:00.000Z",
    note: "Meal prep & bahan segar mingguan",
    createdAt: "2026-12-20T12:15:00.000Z",
  },
  {
    id: "clxtx011",
    walletId: "clxwallet001",
    walletName: "BCA Utama",
    categoryId: "clxcat006",
    categoryName: "Belanja Kebutuhan",
    type: "EXPENSE",
    amount: "540000.00",
    date: "2026-12-22T14:50:00.000Z",
    note: "Perlengkapan kerja & kabel USB-C",
    createdAt: "2026-12-22T14:50:00.000Z",
  },
  {
    id: "clxtx012",
    walletId: "clxwallet002",
    walletName: "GoPay Harian",
    categoryId: "clxcat003",
    categoryName: "Makanan & Minuman",
    type: "EXPENSE",
    amount: "185000.00",
    date: "2026-12-24T11:20:00.000Z",
    note: "Kopi pagi & makan siang nasi padang",
    createdAt: "2026-12-24T11:20:00.000Z",
  },
];

export const MOCK_MONTHLY_CASHFLOW_SERIES: MonthlyCashFlowItem[] = [
  { monthKey: "2026-07", label: "Jul", income: 10200000, expense: 6450000, net: 3750000, balance: 16200000 },
  { monthKey: "2026-08", label: "Agu", income: 11400000, expense: 6820000, net: 4580000, balance: 18900000 },
  { monthKey: "2026-09", label: "Sep", income: 10850000, expense: 5910000, net: 4940000, balance: 21450000 },
  { monthKey: "2026-10", label: "Okt", income: 12100000, expense: 6540000, net: 5560000, balance: 23800000 },
  { monthKey: "2026-11", label: "Nov", income: 11650000, expense: 6120000, net: 5530000, balance: 26100000 },
  { monthKey: "2026-12", label: "Des", income: 12750000, expense: 5570000, net: 7180000, balance: 28400000 },
];

export const AVAILABLE_MONTHS = [
  { value: "2026-12", label: "Desember 2026" },
  { value: "2026-11", label: "November 2026" },
  { value: "2026-10", label: "Oktober 2026" },
] as const;

const CHART_COLOR_PALETTE = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

/**
 * Menghitung `DashboardSummary` secara presisi dari daftar dompet, kategori, dan transaksi.
 * Memastikan hasil selalu konsisten dengan kontrak `GET /api/v1/dashboard/summary`.
 */
export function computeDashboardSummary(
  month: string,
  wallets: readonly Wallet[],
  categories: readonly Category[],
  transactions: readonly Transaction[]
): DashboardSummary {
  const totalBalance = sumDecimalStrings(wallets.map((w) => w.currentBalance));

  const monthTransactions = transactions.filter((tx) => tx.date.startsWith(month));
  const activeTransactions = monthTransactions.length > 0 ? monthTransactions : transactions;

  const totalIncome = sumDecimalStrings(
    activeTransactions.filter((t) => t.type === "INCOME").map((t) => t.amount)
  );
  const totalExpense = sumDecimalStrings(
    activeTransactions.filter((t) => t.type === "EXPENSE").map((t) => t.amount)
  );
  const netCashFlow = subtractDecimalStrings(totalIncome, totalExpense);

  const dailyMap = new Map<string, { incomeCents: bigint; expenseCents: bigint }>();
  for (const tx of activeTransactions) {
    const dayKey = tx.date.slice(0, 10);
    const prev = dailyMap.get(dayKey) ?? { incomeCents: 0n, expenseCents: 0n };
    const cents = decimalStringToCents(tx.amount);
    if (tx.type === "INCOME") {
      prev.incomeCents += cents;
    } else {
      prev.expenseCents += cents;
    }
    dailyMap.set(dayKey, prev);
  }

  const dailyCashFlow: DailyCashFlowPoint[] = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => ({
      date,
      income: centsToDecimalString(val.incomeCents),
      expense: centsToDecimalString(val.expenseCents),
    }));

  const categoryMap = new Map<string, bigint>();
  let totalExpenseCents = 0n;
  for (const tx of activeTransactions) {
    if (tx.type !== "EXPENSE" || !tx.categoryId) continue;
    const cents = decimalStringToCents(tx.amount);
    totalExpenseCents += cents;
    categoryMap.set(tx.categoryId, (categoryMap.get(tx.categoryId) ?? 0n) + cents);
  }

  const expenseByCategory: ExpenseByCategoryItem[] = Array.from(categoryMap.entries())
    .sort(([, a], [, b]) => (b > a ? 1 : b < a ? -1 : 0))
    .map(([categoryId, cents], index) => {
      const cat = categories.find((c) => c.id === categoryId);
      const percentage =
        totalExpenseCents > 0n
          ? Number(((Number(cents) / Number(totalExpenseCents)) * 100).toFixed(1))
          : 0;
      return {
        categoryId,
        categoryName: cat?.name ?? "Lainnya",
        color: cat?.color ?? CHART_COLOR_PALETTE[index % CHART_COLOR_PALETTE.length] ?? "var(--chart-1)",
        total: centsToDecimalString(cents),
        percentage,
      };
    });

  const recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  return {
    month,
    totalBalance,
    totalIncome,
    totalExpense,
    netCashFlow,
    dailyCashFlow,
    expenseByCategory,
    recentTransactions,
  };
}
