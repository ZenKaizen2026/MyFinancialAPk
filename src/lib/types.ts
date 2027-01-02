import type { MyFinancialIconName } from "@/components/icons/my-financial-icon";

/**
 * Tipe data Frontend sesuai kontrak resmi `docs/openapi.yaml`.
 * Semua nominal uang bertipe `DecimalString` (string desimal, mis. "150000.00").
 */
export type DecimalString = string;

export type WalletType =
  | "CASH"
  | "BANK"
  | "EWALLET"
  | "INVESTMENT"
  | "CREDIT_DEBT"
  | "OTHER";

export type CategoryType = "INCOME" | "EXPENSE";

export type TransactionType = "INCOME" | "EXPENSE" | "TRANSFER";

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  classification?: "ASSET" | "LIABILITY";
  liquidityTier?: "CASH_LIQUID" | "INVESTMENT_FIXED" | null;
  initialBalance: DecimalString;
  currentBalance: DecimalString;
  allowNegative?: boolean;
  negativeLimit?: DecimalString | null;
  currency: string;
  color: string | null;
  icon: MyFinancialIconName | string | null;
  createdAt: string;
}

export interface SavingGoal {
  id: string;
  walletId: string;
  walletName: string;
  name: string;
  currentAmount: DecimalString;
  targetAmount: DecimalString;
  progressPercentage: number;
  deadline: string | null;
  icon: string | null;
  color: string | null;
  createdAt: string;
}

export interface CreateSavingGoalPayload {
  name: string;
  targetAmount: DecimalString;
  deadline?: string | null;
  walletId?: string;
  newWallet?: {
    name: string;
    type?: Exclude<WalletType, "CREDIT_DEBT">;
    currency?: string;
    icon?: string | null;
  };
}

export interface UpdateSavingGoalPayload {
  name?: string;
  targetAmount?: DecimalString;
  deadline?: string | null;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon: MyFinancialIconName | string | null;
  color: string | null;
  isDefault: boolean;
}

export interface Transaction {
  id: string;
  walletId: string;
  walletName: string;
  toWalletId?: string | null;
  toWalletName?: string | null;
  categoryId: string | null;
  categoryName: string;
  transferGroupId?: string | null;
  type: TransactionType;
  amount: DecimalString;
  date: string;
  note: string | null;
  createdAt: string;
}

export interface DailyCashFlowPoint {
  date: string;
  income: DecimalString;
  expense: DecimalString;
}

export interface ExpenseByCategoryItem {
  categoryId: string;
  categoryName: string;
  color: string | null;
  total: DecimalString;
  percentage: number;
}

export interface DashboardSummary {
  month: string;
  totalBalance: DecimalString;
  totalIncome: DecimalString;
  totalExpense: DecimalString;
  netCashFlow: DecimalString;
  dailyCashFlow: DailyCashFlowPoint[];
  expenseByCategory: ExpenseByCategoryItem[];
  recentTransactions: Transaction[];
}

export interface FinancialSummary {
  month: string;
  totalAssets: DecimalString;
  totalPositiveAssets?: DecimalString;
  liquidAssets: DecimalString;
  investmentAssets: DecimalString;
  totalLiabilities: DecimalString;
  totalShortTermLiabilities?: DecimalString;
  negativeWalletsCount?: number;
  netWorth: DecimalString;
  liquidityRatio: number;
  monthlyIncome: DecimalString;
  monthlyExpense: DecimalString;
  netCashflow: DecimalString;
}

export interface TransferPrefill {
  fromWalletId?: string;
  toWalletId?: string;
  amount?: DecimalString;
  note?: string;
}

export interface MonthlyCashFlowItem {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
  net: number;
  balance: number;
}

export interface WeeklyCashFlowItem {
  week: 1 | 2 | 3 | 4;
  label: string;
  rangeLabel: string;
  income: number;
  expense: number;
  net: number;
}

export interface CreateTransactionInput {
  walletId: string;
  toWalletId?: string | null;
  categoryId?: string | null;
  type: TransactionType;
  amount: DecimalString;
  date: string;
  note?: string | null;
}

export interface UpdateTransactionInput {
  walletId?: string;
  toWalletId?: string | null;
  categoryId?: string | null;
  type?: TransactionType;
  amount?: DecimalString;
  date?: string;
  note?: string | null;
}

export interface CreateTransferPayload {
  fromWalletId: string;
  toWalletId: string;
  amount: DecimalString;
  adminFee?: DecimalString;
  adminFeeCategoryId?: string | null;
  date: string;
  note?: string | null;
}

export interface CreateCodSettlementPayload {
  fromWalletId: string;
  toWalletId: string;
  deductedAmount: DecimalString;
  cashReceived: DecimalString;
  incomeCategoryId?: string | null;
  date: string;
  note?: string | null;
}

export interface TransferMutationResponse {
  transfer: Transaction;
  adminFeeTransaction: Transaction | null;
  transferGroupId: string | null;
}

export interface CodSettlementMutationResponse {
  transfer: Transaction;
  incomeTransaction: Transaction | null;
  transferGroupId: string | null;
}

export interface CreateWalletInput {
  name: string;
  type: WalletType;
  initialBalance: DecimalString;
  allowNegative?: boolean;
  negativeLimit?: DecimalString | null;
  currency?: string;
  color?: string | null;
  icon?: MyFinancialIconName | null;
}

export interface UpdateWalletInput {
  name?: string;
  type?: WalletType;
  initialBalance?: DecimalString;
  allowNegative?: boolean;
  negativeLimit?: DecimalString | null;
  color?: string | null;
  icon?: MyFinancialIconName | null;
}

export interface CreateCategoryInput {
  name: string;
  type: CategoryType;
  icon?: MyFinancialIconName | null;
  color?: string | null;
}

export interface UpdateCategoryInput {
  name?: string;
  icon?: MyFinancialIconName | null;
  color?: string | null;
}

const VALID_CUSTOM_ICONS = new Set<MyFinancialIconName>([
  "nav-dashboard",
  "nav-transactions",
  "nav-cashflow",
  "nav-wallets",
  "nav-expenses",
  "nav-reports",
  "nav-ai-assistant",
  "nav-recommendations",
  "act-add-plus",
  "act-transfer",
  "act-calendar",
  "act-notification",
  "act-settings",
  "act-sun",
  "act-moon",
  "act-download",
  "act-logout",
  "cat-salary",
  "cat-food",
  "cat-transport",
  "cat-bills",
  "cat-shopping",
  "cat-health",
  "wallet-bank",
  "wallet-ewallet",
  "wallet-shopeepay",
  "wallet-gopay",
]);

export function resolveWalletIcon(
  type: WalletType,
  icon?: string | null
): MyFinancialIconName {
  if (icon && VALID_CUSTOM_ICONS.has(icon as MyFinancialIconName)) {
    return icon as MyFinancialIconName;
  }
  switch (type) {
    case "BANK":
      return "wallet-bank";
    case "EWALLET":
      return "wallet-ewallet";
    case "CASH":
    case "OTHER":
    default:
      return "nav-wallets";
  }
}

export function resolveCategoryIcon(
  categoryName: string,
  icon?: string | null
): MyFinancialIconName {
  if (icon && VALID_CUSTOM_ICONS.has(icon as MyFinancialIconName)) {
    return icon as MyFinancialIconName;
  }
  const lower = categoryName.toLowerCase();
  if (lower.includes("gaji") || lower.includes("bonus") || lower.includes("freelance")) {
    return "cat-salary";
  }
  if (lower.includes("makan") || lower.includes("kopi") || lower.includes("minum")) {
    return "cat-food";
  }
  if (lower.includes("transport") || lower.includes("bensin") || lower.includes("ojek")) {
    return "cat-transport";
  }
  if (lower.includes("tagihan") || lower.includes("listrik") || lower.includes("internet") || lower.includes("sewa")) {
    return "cat-bills";
  }
  if (lower.includes("belanja") || lower.includes("hiburan")) {
    return "cat-shopping";
  }
  if (lower.includes("kesehatan") || lower.includes("obat") || lower.includes("dokter")) {
    return "cat-health";
  }
  return "nav-expenses";
}

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  CASH: "Tunai",
  BANK: "Rekening Bank",
  EWALLET: "E-Wallet",
  INVESTMENT: "Investasi",
  CREDIT_DEBT: "Kartu Kredit / Utang",
  OTHER: "Lainnya",
};

export function formatShortDateID(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatMonthLabelID(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return monthKey;
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
}

export interface MonthOption {
  value: string;
  label: string;
}

const MONTH_KEY_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Menghasilkan daftar opsi bulan dinamis (terbaru → terlama, default 12 bulan terakhir)
 * berdasarkan tanggal saat ini agar pemilih bulan selalu sinkron saat berganti bulan/tahun.
 */
export function generateAvailableMonths(
  count = 12,
  referenceDate: Date = new Date(),
  selectedMonth?: string,
): MonthOption[] {
  const safeCount = Math.max(1, count);
  const year = referenceDate.getFullYear();
  const monthIndex = referenceDate.getMonth();
  const values = new Set<string>();

  for (let offset = 0; offset < safeCount; offset += 1) {
    const d = new Date(year, monthIndex - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    values.add(key);
  }

  if (selectedMonth && MONTH_KEY_REGEX.test(selectedMonth)) {
    values.add(selectedMonth);
  }

  return Array.from(values)
    .sort((a, b) => b.localeCompare(a))
    .map((value) => ({
      value,
      label: formatMonthLabelID(value),
    }));
}
