"use client";

import * as React from "react";
import {
  centsToDecimalString,
  decimalStringToCents,
} from "@/lib/money";
import {
  INITIAL_MOCK_CATEGORIES,
  INITIAL_MOCK_TRANSACTIONS,
  INITIAL_MOCK_WALLETS,
  MOCK_MONTHLY_CASHFLOW_SERIES,
  MOCK_USER,
  computeDashboardSummary,
} from "@/lib/mock-data";
import type {
  Category,
  CreateCategoryInput,
  CreateTransactionInput,
  CreateWalletInput,
  DashboardSummary,
  MonthlyCashFlowItem,
  Transaction,
  UpdateCategoryInput,
  UpdateTransactionInput,
  UpdateWalletInput,
  User,
  Wallet,
} from "@/lib/types";

interface FinanceContextValue {
  user: User;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  summary: DashboardSummary;
  monthlySeries: MonthlyCashFlowItem[];

  // Modal controls
  isTransactionModalOpen: boolean;
  editingTransaction: Transaction | null;
  openCreateTransactionModal: (defaultType?: "INCOME" | "EXPENSE") => void;
  openEditTransactionModal: (tx: Transaction) => void;
  closeTransactionModal: () => void;
  defaultTransactionType: "INCOME" | "EXPENSE";

  isReportsModalOpen: boolean;
  openReportsModal: () => void;
  closeReportsModal: () => void;

  // CRUD actions (Fase 3 mock — Fase 4 ganti ke REST API /api/v1/*)
  createTransaction: (input: CreateTransactionInput) => Transaction;
  updateTransaction: (id: string, input: UpdateTransactionInput) => Transaction | null;
  deleteTransaction: (id: string) => void;

  createWallet: (input: CreateWalletInput) => Wallet;
  updateWallet: (id: string, input: UpdateWalletInput) => Wallet | null;
  deleteWallet: (id: string) => { ok: true } | { ok: false; message: string };

  createCategory: (input: CreateCategoryInput) => Category;
  updateCategory: (id: string, input: UpdateCategoryInput) => Category | null;
  deleteCategory: (id: string) => { ok: true } | { ok: false; message: string };
}

const FinanceContext = React.createContext<FinanceContextValue | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [selectedMonth, setSelectedMonth] = React.useState<string>("2026-12");
  const [wallets, setWallets] = React.useState<Wallet[]>(INITIAL_MOCK_WALLETS);
  const [categories, setCategories] = React.useState<Category[]>(INITIAL_MOCK_CATEGORIES);
  const [transactions, setTransactions] = React.useState<Transaction[]>(
    INITIAL_MOCK_TRANSACTIONS
  );

  const [isTransactionModalOpen, setIsTransactionModalOpen] = React.useState(false);
  const [editingTransaction, setEditingTransaction] = React.useState<Transaction | null>(null);
  const [defaultTransactionType, setDefaultTransactionType] = React.useState<"INCOME" | "EXPENSE">(
    "EXPENSE"
  );
  const [isReportsModalOpen, setIsReportsModalOpen] = React.useState(false);

  const summary = React.useMemo(
    () => computeDashboardSummary(selectedMonth, wallets, categories, transactions),
    [selectedMonth, wallets, categories, transactions]
  );

  const monthlySeries = React.useMemo<MonthlyCashFlowItem[]>(() => {
    const currentIncome = Number(decimalStringToCents(summary.totalIncome)) / 100;
    const currentExpense = Number(decimalStringToCents(summary.totalExpense)) / 100;
    const currentNet = Number(decimalStringToCents(summary.netCashFlow)) / 100;
    const currentBalance = Number(decimalStringToCents(summary.totalBalance)) / 100;

    return MOCK_MONTHLY_CASHFLOW_SERIES.map((item) =>
      item.monthKey === "2026-12"
        ? {
            ...item,
            income: currentIncome,
            expense: currentExpense,
            net: currentNet,
            balance: currentBalance,
          }
        : item
    );
  }, [summary]);

  const openCreateTransactionModal = React.useCallback(
    (type: "INCOME" | "EXPENSE" = "EXPENSE") => {
      setEditingTransaction(null);
      setDefaultTransactionType(type);
      setIsTransactionModalOpen(true);
    },
    []
  );

  const openEditTransactionModal = React.useCallback((tx: Transaction) => {
    setEditingTransaction(tx);
    setDefaultTransactionType(tx.type);
    setIsTransactionModalOpen(true);
  }, []);

  const closeTransactionModal = React.useCallback(() => {
    setIsTransactionModalOpen(false);
    setEditingTransaction(null);
  }, []);

  const createTransaction = React.useCallback(
    (input: CreateTransactionInput): Transaction => {
      const wallet = wallets.find((w) => w.id === input.walletId);
      const category = categories.find((c) => c.id === input.categoryId);
      const nowIso = new Date().toISOString();
      const newTx: Transaction = {
        id: `clxtx${Date.now()}`,
        walletId: input.walletId,
        walletName: wallet?.name ?? "Dompet",
        categoryId: input.categoryId,
        categoryName: category?.name ?? "Kategori",
        type: input.type,
        amount: input.amount,
        date: input.date,
        note: input.note?.trim() ? input.note.trim() : null,
        createdAt: nowIso,
      };

      setTransactions((prev) => [newTx, ...prev]);

      // Update saldo dompet terkait secara presisi dengan BigInt cents
      const deltaCents =
        input.type === "INCOME"
          ? decimalStringToCents(input.amount)
          : -decimalStringToCents(input.amount);

      setWallets((prev) =>
        prev.map((w) => {
          if (w.id !== input.walletId) return w;
          const nextCents = decimalStringToCents(w.currentBalance) + deltaCents;
          return { ...w, currentBalance: centsToDecimalString(nextCents) };
        })
      );

      return newTx;
    },
    [wallets, categories]
  );

  const updateTransaction = React.useCallback(
    (id: string, input: UpdateTransactionInput): Transaction | null => {
      const existing = transactions.find((t) => t.id === id);
      if (!existing) return null;

      const nextWalletId = input.walletId ?? existing.walletId;
      const nextCategoryId = input.categoryId ?? existing.categoryId;
      const nextType = input.type ?? existing.type;
      const nextAmount = input.amount ?? existing.amount;
      const wallet = wallets.find((w) => w.id === nextWalletId);
      const category = categories.find((c) => c.id === nextCategoryId);

      const updated: Transaction = {
        ...existing,
        walletId: nextWalletId,
        walletName: wallet?.name ?? existing.walletName,
        categoryId: nextCategoryId,
        categoryName: category?.name ?? existing.categoryName,
        type: nextType,
        amount: nextAmount,
        date: input.date ?? existing.date,
        note: input.note !== undefined ? input.note : existing.note,
      };

      setTransactions((prev) => prev.map((t) => (t.id === id ? updated : t)));

      // Rollback efek saldo lama dan terapkan efek saldo baru
      const oldDelta =
        existing.type === "INCOME"
          ? decimalStringToCents(existing.amount)
          : -decimalStringToCents(existing.amount);
      const newDelta =
        updated.type === "INCOME"
          ? decimalStringToCents(updated.amount)
          : -decimalStringToCents(updated.amount);

      setWallets((prev) =>
        prev.map((w) => {
          let cents = decimalStringToCents(w.currentBalance);
          if (w.id === existing.walletId) cents -= oldDelta;
          if (w.id === updated.walletId) cents += newDelta;
          return { ...w, currentBalance: centsToDecimalString(cents) };
        })
      );

      return updated;
    },
    [transactions, wallets, categories]
  );

  const deleteTransaction = React.useCallback(
    (id: string) => {
      const existing = transactions.find((t) => t.id === id);
      if (!existing) return;

      setTransactions((prev) => prev.filter((t) => t.id !== id));

      const oldDelta =
        existing.type === "INCOME"
          ? decimalStringToCents(existing.amount)
          : -decimalStringToCents(existing.amount);

      setWallets((prev) =>
        prev.map((w) => {
          if (w.id !== existing.walletId) return w;
          const nextCents = decimalStringToCents(w.currentBalance) - oldDelta;
          return { ...w, currentBalance: centsToDecimalString(nextCents) };
        })
      );
    },
    [transactions]
  );

  const createWallet = React.useCallback((input: CreateWalletInput): Wallet => {
    const wallet: Wallet = {
      id: `clxwallet${Date.now()}`,
      name: input.name.trim(),
      type: input.type,
      initialBalance: input.initialBalance,
      currentBalance: input.initialBalance,
      currency: input.currency ?? "IDR",
      color: input.color ?? "var(--chart-1)",
      icon: input.icon ?? null,
      createdAt: new Date().toISOString(),
    };
    setWallets((prev) => [...prev, wallet]);
    return wallet;
  }, []);

  const updateWallet = React.useCallback(
    (id: string, input: UpdateWalletInput): Wallet | null => {
      const existing = wallets.find((w) => w.id === id);
      if (!existing) return null;

      let nextCurrentBalance = existing.currentBalance;
      if (input.initialBalance !== undefined) {
        const diff =
          decimalStringToCents(input.initialBalance) -
          decimalStringToCents(existing.initialBalance);
        nextCurrentBalance = centsToDecimalString(
          decimalStringToCents(existing.currentBalance) + diff
        );
      }

      const updated: Wallet = {
        ...existing,
        name: input.name !== undefined ? input.name.trim() : existing.name,
        type: input.type ?? existing.type,
        initialBalance: input.initialBalance ?? existing.initialBalance,
        currentBalance: nextCurrentBalance,
        color: input.color !== undefined ? input.color : existing.color,
        icon: input.icon !== undefined ? input.icon : existing.icon,
      };

      setWallets((prev) => prev.map((w) => (w.id === id ? updated : w)));
      if (input.name !== undefined) {
        setTransactions((prev) =>
          prev.map((t) => (t.walletId === id ? { ...t, walletName: updated.name } : t))
        );
      }
      return updated;
    },
    [wallets]
  );

  const deleteWallet = React.useCallback(
    (id: string): { ok: true } | { ok: false; message: string } => {
      const hasTx = transactions.some((t) => t.walletId === id);
      if (hasTx) {
        return {
          ok: false,
          message: "Dompet tidak dapat dihapus karena masih memiliki transaksi terkait.",
        };
      }
      setWallets((prev) => prev.filter((w) => w.id !== id));
      return { ok: true };
    },
    [transactions]
  );

  const createCategory = React.useCallback((input: CreateCategoryInput): Category => {
    const category: Category = {
      id: `clxcat${Date.now()}`,
      name: input.name.trim(),
      type: input.type,
      icon: input.icon ?? null,
      color: input.color ?? "var(--chart-1)",
      isDefault: false,
    };
    setCategories((prev) => [...prev, category]);
    return category;
  }, []);

  const updateCategory = React.useCallback(
    (id: string, input: UpdateCategoryInput): Category | null => {
      const existing = categories.find((c) => c.id === id);
      if (!existing) return null;

      const updated: Category = {
        ...existing,
        name: input.name !== undefined ? input.name.trim() : existing.name,
        icon: input.icon !== undefined ? input.icon : existing.icon,
        color: input.color !== undefined ? input.color : existing.color,
      };

      setCategories((prev) => prev.map((c) => (c.id === id ? updated : c)));
      if (input.name !== undefined) {
        setTransactions((prev) =>
          prev.map((t) => (t.categoryId === id ? { ...t, categoryName: updated.name } : t))
        );
      }
      return updated;
    },
    [categories]
  );

  const deleteCategory = React.useCallback(
    (id: string): { ok: true } | { ok: false; message: string } => {
      const hasTx = transactions.some((t) => t.categoryId === id);
      if (hasTx) {
        return {
          ok: false,
          message: "Kategori tidak dapat dihapus karena masih digunakan pada transaksi.",
        };
      }
      setCategories((prev) => prev.filter((c) => c.id !== id));
      return { ok: true };
    },
    [transactions]
  );

  const value = React.useMemo<FinanceContextValue>(
    () => ({
      user: MOCK_USER,
      selectedMonth,
      setSelectedMonth,
      wallets,
      categories,
      transactions,
      summary,
      monthlySeries,
      isTransactionModalOpen,
      editingTransaction,
      openCreateTransactionModal,
      openEditTransactionModal,
      closeTransactionModal,
      defaultTransactionType,
      isReportsModalOpen,
      openReportsModal: () => setIsReportsModalOpen(true),
      closeReportsModal: () => setIsReportsModalOpen(false),
      createTransaction,
      updateTransaction,
      deleteTransaction,
      createWallet,
      updateWallet,
      deleteWallet,
      createCategory,
      updateCategory,
      deleteCategory,
    }),
    [
      selectedMonth,
      wallets,
      categories,
      transactions,
      summary,
      monthlySeries,
      isTransactionModalOpen,
      editingTransaction,
      openCreateTransactionModal,
      openEditTransactionModal,
      closeTransactionModal,
      defaultTransactionType,
      isReportsModalOpen,
      createTransaction,
      updateTransaction,
      deleteTransaction,
      createWallet,
      updateWallet,
      deleteWallet,
      createCategory,
      updateCategory,
      deleteCategory,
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
