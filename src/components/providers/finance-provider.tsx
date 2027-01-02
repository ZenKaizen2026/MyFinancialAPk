"use client";

import * as React from "react";
import { useSession } from "@/lib/auth-client";
import { decimalStringToCents } from "@/lib/money";
import type {
  Category,
  CodSettlementMutationResponse,
  CreateCategoryInput,
  CreateCodSettlementPayload,
  CreateSavingGoalPayload,
  CreateTransactionInput,
  CreateTransferPayload,
  CreateWalletInput,
  DashboardSummary,
  FinancialSummary,
  MonthlyCashFlowItem,
  SavingGoal,
  Transaction,
  TransactionType,
  TransferMutationResponse,
  TransferPrefill,
  UpdateCategoryInput,
  UpdateSavingGoalPayload,
  UpdateTransactionInput,
  UpdateWalletInput,
  User,
  Wallet,
  WeeklyCashFlowItem,
} from "@/lib/types";

export type MutationResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; message: string };

interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
  };
}

interface BackendDashboardSummary {
  month: string;
  totalBalance: string;
  monthlyIncome: string;
  monthlyExpense: string;
  netCashflow: string;
  byCategory: Array<{
    categoryId: string;
    categoryName: string;
    color: string | null;
    icon: string | null;
    total: string;
    percentage: number;
  }>;
  monthlySeries: Array<{
    month: string;
    label: string;
    income: string;
    expense: string;
    net: string;
  }>;
  weeklySeries?: Array<{
    week: 1 | 2 | 3 | 4;
    label: string;
    rangeLabel: string;
    income: string;
    expense: string;
    net: string;
  }>;
  dailyCashFlow: Array<{
    date: string;
    income: string;
    expense: string;
  }>;
  recentTransactions: Transaction[];
}

function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function createEmptyFinancialSummary(month: string): FinancialSummary {
  return {
    month,
    totalAssets: "0.00",
    liquidAssets: "0.00",
    investmentAssets: "0.00",
    totalLiabilities: "0.00",
    netWorth: "0.00",
    liquidityRatio: 0,
    monthlyIncome: "0.00",
    monthlyExpense: "0.00",
    netCashflow: "0.00",
  };
}

function createEmptySummary(month: string): DashboardSummary {
  return {
    month,
    totalBalance: "0.00",
    totalIncome: "0.00",
    totalExpense: "0.00",
    netCashFlow: "0.00",
    expenseByCategory: [],
    dailyCashFlow: [],
    recentTransactions: [],
  };
}

async function apiRequest<T>(
  url: string,
  init?: RequestInit
): Promise<MutationResult<T>> {
  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      credentials: "include",
    });

    if (response.status === 204) {
      return { ok: true, data: undefined as T };
    }

    const json = (await response.json().catch(() => ({}))) as
      | ({ data?: T } & ApiErrorPayload)
      | undefined;

    if (!response.ok) {
      return {
        ok: false,
        message:
          json?.error?.message ||
          `Permintaan gagal (HTTP ${response.status}).`,
      };
    }

    return { ok: true, data: (json?.data ?? (undefined as T)) as T };
  } catch {
    return {
      ok: false,
      message: "Tidak dapat terhubung ke server. Periksa koneksi Anda.",
    };
  }
}

interface FinanceContextValue {
  user: User;
  isLoading: boolean;
  isInitialLoading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  isBalanceHidden: boolean;
  toggleBalanceVisibility: () => void;
  wallets: Wallet[];
  savingGoals: SavingGoal[];
  categories: Category[];
  transactions: Transaction[];
  summary: DashboardSummary;
  financialSummary: FinancialSummary;
  monthlySeries: MonthlyCashFlowItem[];
  weeklySeries: WeeklyCashFlowItem[];

  // Modal controls
  isTransactionModalOpen: boolean;
  editingTransaction: Transaction | null;
  transferPrefill: TransferPrefill | null;
  openCreateTransactionModal: (
    defaultType?: TransactionType,
    prefill?: TransferPrefill
  ) => void;
  openEditTransactionModal: (tx: Transaction) => void;
  closeTransactionModal: () => void;
  defaultTransactionType: TransactionType;

  isReportsModalOpen: boolean;
  openReportsModal: () => void;
  closeReportsModal: () => void;

  // Live REST API CRUD actions
  createTransaction: (
    input: CreateTransactionInput
  ) => Promise<MutationResult<Transaction>>;
  createTransfer: (
    input: CreateTransferPayload
  ) => Promise<MutationResult<TransferMutationResponse>>;
  createCodSettlement: (
    input: CreateCodSettlementPayload
  ) => Promise<MutationResult<CodSettlementMutationResponse>>;
  updateTransaction: (
    id: string,
    input: UpdateTransactionInput
  ) => Promise<MutationResult<Transaction>>;
  deleteTransaction: (id: string) => Promise<MutationResult<void>>;

  createWallet: (input: CreateWalletInput) => Promise<MutationResult<Wallet>>;
  updateWallet: (
    id: string,
    input: UpdateWalletInput
  ) => Promise<MutationResult<Wallet>>;
  deleteWallet: (id: string) => Promise<MutationResult<void>>;

  createCategory: (
    input: CreateCategoryInput
  ) => Promise<MutationResult<Category>>;
  updateCategory: (
    id: string,
    input: UpdateCategoryInput
  ) => Promise<MutationResult<Category>>;
  deleteCategory: (id: string) => Promise<MutationResult<void>>;

  createSavingGoal: (
    input: CreateSavingGoalPayload
  ) => Promise<MutationResult<SavingGoal>>;
  updateSavingGoal: (
    id: string,
    input: UpdateSavingGoalPayload
  ) => Promise<MutationResult<SavingGoal>>;
  deleteSavingGoal: (id: string) => Promise<MutationResult<void>>;
}

const FinanceContext = React.createContext<FinanceContextValue | null>(null);

const PRIVACY_MODE_STORAGE_KEY = "myfinancial:privacy-mode";

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const { data: sessionData } = useSession();
  const [selectedMonth, setSelectedMonth] = React.useState<string>(() =>
    getCurrentMonthKey()
  );
  const [isBalanceHidden, setIsBalanceHidden] = React.useState(false);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PRIVACY_MODE_STORAGE_KEY);
      if (saved === "1" || saved === "true") {
        setIsBalanceHidden(true);
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia (mis. mode privasi ketat)
    }
  }, []);

  const toggleBalanceVisibility = React.useCallback(() => {
    setIsBalanceHidden((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(PRIVACY_MODE_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Abaikan error penyimpanan lokal
      }
      return next;
    });
  }, []);
  const [wallets, setWallets] = React.useState<Wallet[]>([]);
  const [savingGoals, setSavingGoals] = React.useState<SavingGoal[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [summary, setSummary] = React.useState<DashboardSummary>(() =>
    createEmptySummary(getCurrentMonthKey())
  );
  const [financialSummary, setFinancialSummary] = React.useState<FinancialSummary>(
    () => createEmptyFinancialSummary(getCurrentMonthKey())
  );
  const [monthlySeries, setMonthlySeries] = React.useState<MonthlyCashFlowItem[]>([]);
  const [weeklySeries, setWeeklySeries] = React.useState<WeeklyCashFlowItem[]>([]);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [hasLoadedOnce, setHasLoadedOnce] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const [isTransactionModalOpen, setIsTransactionModalOpen] = React.useState(false);
  const [editingTransaction, setEditingTransaction] = React.useState<Transaction | null>(null);
  const [transferPrefill, setTransferPrefill] = React.useState<TransferPrefill | null>(null);
  const [defaultTransactionType, setDefaultTransactionType] = React.useState<TransactionType>(
    "EXPENSE"
  );
  const [isReportsModalOpen, setIsReportsModalOpen] = React.useState(false);

  const user = React.useMemo<User>(
    () => ({
      id: sessionData?.user?.id ?? "",
      name: sessionData?.user?.name ?? "Pengguna MyFinancial",
      email: sessionData?.user?.email ?? "",
      createdAt:
        sessionData?.user?.createdAt instanceof Date
          ? sessionData.user.createdAt.toISOString()
          : new Date().toISOString(),
    }),
    [sessionData]
  );

  const refreshData = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const [
      walletsRes,
      categoriesRes,
      txRes,
      summaryRes,
      financialRes,
      goalsRes,
    ] = await Promise.all([
      apiRequest<Wallet[]>("/api/v1/wallets"),
      apiRequest<Category[]>("/api/v1/categories"),
      apiRequest<Transaction[]>("/api/v1/transactions?limit=100"),
      apiRequest<BackendDashboardSummary>(
        `/api/v1/dashboard/summary?month=${encodeURIComponent(selectedMonth)}`
      ),
      apiRequest<FinancialSummary>(
        `/api/v1/dashboard/financial-summary?month=${encodeURIComponent(selectedMonth)}`
      ),
      apiRequest<SavingGoal[]>("/api/v1/saving-goals"),
    ]);

    if (!walletsRes.ok) {
      setError(walletsRes.message);
      setIsLoading(false);
      setHasLoadedOnce(true);
      return;
    }

    setWallets(walletsRes.data ?? []);
    if (categoriesRes.ok) setCategories(categoriesRes.data ?? []);
    if (txRes.ok) setTransactions(txRes.data ?? []);
    if (goalsRes.ok) setSavingGoals(goalsRes.data ?? []);
    if (financialRes.ok && financialRes.data) {
      setFinancialSummary(financialRes.data);
    } else {
      setFinancialSummary(createEmptyFinancialSummary(selectedMonth));
    }

    if (summaryRes.ok && summaryRes.data) {
      const s = summaryRes.data;
      setSummary({
        month: s.month,
        totalBalance: s.totalBalance,
        totalIncome: s.monthlyIncome,
        totalExpense: s.monthlyExpense,
        netCashFlow: s.netCashflow,
        expenseByCategory: s.byCategory.map((item) => ({
          categoryId: item.categoryId,
          categoryName: item.categoryName,
          color: item.color,
          total: item.total,
          percentage: item.percentage,
        })),
        dailyCashFlow: s.dailyCashFlow,
        recentTransactions: s.recentTransactions,
      });

      const currentBalanceNum =
        Number(decimalStringToCents(s.totalBalance)) / 100;
      setMonthlySeries(
        s.monthlySeries.map((item) => ({
          monthKey: item.month,
          label: item.label,
          income: Number(decimalStringToCents(item.income)) / 100,
          expense: Number(decimalStringToCents(item.expense)) / 100,
          net: Number(decimalStringToCents(item.net)) / 100,
          balance: currentBalanceNum,
        }))
      );

      setWeeklySeries(
        (s.weeklySeries ?? []).map((item) => ({
          week: item.week,
          label: item.label,
          rangeLabel: item.rangeLabel,
          income: Number(decimalStringToCents(item.income)) / 100,
          expense: Number(decimalStringToCents(item.expense)) / 100,
          net: Number(decimalStringToCents(item.net)) / 100,
        }))
      );
    } else {
      setSummary(createEmptySummary(selectedMonth));
      setMonthlySeries([]);
      setWeeklySeries([]);
    }

    if (financialRes.ok && financialRes.data) {
      setFinancialSummary(financialRes.data);
    } else {
      setFinancialSummary(createEmptyFinancialSummary(selectedMonth));
    }

    setIsLoading(false);
    setHasLoadedOnce(true);
  }, [selectedMonth]);

  React.useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const openCreateTransactionModal = React.useCallback(
    (type: TransactionType = "EXPENSE", prefill?: TransferPrefill) => {
      setEditingTransaction(null);
      setTransferPrefill(prefill ?? null);
      setDefaultTransactionType(type);
      setIsTransactionModalOpen(true);
    },
    []
  );

  const openEditTransactionModal = React.useCallback((tx: Transaction) => {
    setEditingTransaction(tx);
    setTransferPrefill(null);
    setDefaultTransactionType(tx.type);
    setIsTransactionModalOpen(true);
  }, []);

  const closeTransactionModal = React.useCallback(() => {
    setIsTransactionModalOpen(false);
    setEditingTransaction(null);
    setTransferPrefill(null);
  }, []);

  const createTransaction = React.useCallback(
    async (input: CreateTransactionInput): Promise<MutationResult<Transaction>> => {
      const res = await apiRequest<Transaction>("/api/v1/transactions", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const createTransfer = React.useCallback(
    async (
      input: CreateTransferPayload
    ): Promise<MutationResult<TransferMutationResponse>> => {
      const res = await apiRequest<TransferMutationResponse>("/api/v1/transfers", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const createCodSettlement = React.useCallback(
    async (
      input: CreateCodSettlementPayload
    ): Promise<MutationResult<CodSettlementMutationResponse>> => {
      const res = await apiRequest<CodSettlementMutationResponse>(
        "/api/v1/transfers/cod-settlement",
        {
          method: "POST",
          body: JSON.stringify(input),
        }
      );
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const updateTransaction = React.useCallback(
    async (
      id: string,
      input: UpdateTransactionInput
    ): Promise<MutationResult<Transaction>> => {
      const res = await apiRequest<Transaction>(`/api/v1/transactions/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      });
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const deleteTransaction = React.useCallback(
    async (id: string): Promise<MutationResult<void>> => {
      const res = await apiRequest<void>(`/api/v1/transactions/${id}`, {
        method: "DELETE",
      });
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const createWallet = React.useCallback(
    async (input: CreateWalletInput): Promise<MutationResult<Wallet>> => {
      const res = await apiRequest<Wallet>("/api/v1/wallets", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const updateWallet = React.useCallback(
    async (
      id: string,
      input: UpdateWalletInput
    ): Promise<MutationResult<Wallet>> => {
      const res = await apiRequest<Wallet>(`/api/v1/wallets/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      });
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const deleteWallet = React.useCallback(
    async (id: string): Promise<MutationResult<void>> => {
      const res = await apiRequest<void>(`/api/v1/wallets/${id}`, {
        method: "DELETE",
      });
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const createCategory = React.useCallback(
    async (input: CreateCategoryInput): Promise<MutationResult<Category>> => {
      const res = await apiRequest<Category>("/api/v1/categories", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const updateCategory = React.useCallback(
    async (
      id: string,
      input: UpdateCategoryInput
    ): Promise<MutationResult<Category>> => {
      const res = await apiRequest<Category>(`/api/v1/categories/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      });
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const deleteCategory = React.useCallback(
    async (id: string): Promise<MutationResult<void>> => {
      const res = await apiRequest<void>(`/api/v1/categories/${id}`, {
        method: "DELETE",
      });
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const createSavingGoal = React.useCallback(
    async (
      input: CreateSavingGoalPayload
    ): Promise<MutationResult<SavingGoal>> => {
      const res = await apiRequest<SavingGoal>("/api/v1/saving-goals", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const updateSavingGoal = React.useCallback(
    async (
      id: string,
      input: UpdateSavingGoalPayload
    ): Promise<MutationResult<SavingGoal>> => {
      const res = await apiRequest<SavingGoal>(`/api/v1/saving-goals/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      });
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const deleteSavingGoal = React.useCallback(
    async (id: string): Promise<MutationResult<void>> => {
      const res = await apiRequest<void>(`/api/v1/saving-goals/${id}`, {
        method: "DELETE",
      });
      if (res.ok) await refreshData();
      return res;
    },
    [refreshData]
  );

  const value = React.useMemo<FinanceContextValue>(
    () => ({
      user,
      isLoading,
      isInitialLoading: !hasLoadedOnce && isLoading,
      error,
      refreshData,
      selectedMonth,
      setSelectedMonth,
      isBalanceHidden,
      toggleBalanceVisibility,
      wallets,
      savingGoals,
      categories,
      transactions,
      summary,
      financialSummary,
      monthlySeries,
      weeklySeries,
      isTransactionModalOpen,
      editingTransaction,
      transferPrefill,
      openCreateTransactionModal,
      openEditTransactionModal,
      closeTransactionModal,
      defaultTransactionType,
      isReportsModalOpen,
      openReportsModal: () => setIsReportsModalOpen(true),
      closeReportsModal: () => setIsReportsModalOpen(false),
      createTransaction,
      createTransfer,
      createCodSettlement,
      updateTransaction,
      deleteTransaction,
      createWallet,
      updateWallet,
      deleteWallet,
      createCategory,
      updateCategory,
      deleteCategory,
      createSavingGoal,
      updateSavingGoal,
      deleteSavingGoal,
    }),
    [
      user,
      isLoading,
      hasLoadedOnce,
      error,
      refreshData,
      selectedMonth,
      isBalanceHidden,
      toggleBalanceVisibility,
      wallets,
      savingGoals,
      categories,
      transactions,
      summary,
      financialSummary,
      monthlySeries,
      weeklySeries,
      isTransactionModalOpen,
      editingTransaction,
      transferPrefill,
      openCreateTransactionModal,
      openEditTransactionModal,
      closeTransactionModal,
      defaultTransactionType,
      isReportsModalOpen,
      createTransaction,
      createTransfer,
      createCodSettlement,
      updateTransaction,
      deleteTransaction,
      createWallet,
      updateWallet,
      deleteWallet,
      createCategory,
      updateCategory,
      deleteCategory,
      createSavingGoal,
      updateSavingGoal,
      deleteSavingGoal,
    ]
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const ctx = React.useContext(FinanceContext);
  if (!ctx) {
    throw new Error("useFinance harus digunakan di dalam FinanceProvider.");
  }
  return ctx;
}
