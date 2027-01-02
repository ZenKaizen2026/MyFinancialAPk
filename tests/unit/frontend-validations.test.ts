import { describe, expect, it } from "vitest";
import {
  normalizeToDecimalString,
  sanitizeCurrencyInput,
} from "@/components/shared/currency-input";
import {
  INITIAL_MOCK_CATEGORIES,
  INITIAL_MOCK_TRANSACTIONS,
  INITIAL_MOCK_WALLETS,
  computeDashboardSummary,
} from "@/lib/mock-data";
import {
  generateAvailableMonths,
  resolveCategoryIcon,
  resolveWalletIcon,
} from "@/lib/types";
import {
  categoryFormSchema,
  loginFormSchema,
  registerFormSchema,
  transactionFormSchema,
  walletFormSchema,
} from "@/lib/validations";

describe("Frontend Zod Validations", () => {
  it("menerima input transaksi valid dan menolak nominal <= 0", () => {
    const ok = transactionFormSchema.safeParse({
      type: "EXPENSE",
      amount: "150000.00",
      walletId: "clxwallet001",
      categoryId: "clxcat003",
      date: "2026-12-24",
      note: "Makan siang",
    });
    expect(ok.success).toBe(true);

    const zero = transactionFormSchema.safeParse({
      type: "EXPENSE",
      amount: "0.00",
      walletId: "clxwallet001",
      categoryId: "clxcat003",
      date: "2026-12-24",
    });
    expect(zero.success).toBe(false);
  });

  it("memvalidasi form dompet dan kategori dengan benar", () => {
    expect(
      walletFormSchema.safeParse({
        name: "BCA Utama",
        type: "BANK",
        initialBalance: "0.00",
      }).success
    ).toBe(true);

    expect(
      walletFormSchema.safeParse({
        name: "",
        type: "BANK",
        initialBalance: "-500.00",
      }).success
    ).toBe(false);

    expect(
      walletFormSchema.safeParse({
        name: "ShopeePay Utama",
        type: "EWALLET",
        initialBalance: "250000.00",
        icon: "wallet-shopeepay",
      }).success
    ).toBe(true);

    expect(
      walletFormSchema.safeParse({
        name: "GoPay Harian",
        type: "EWALLET",
        initialBalance: "100000.00",
        icon: "wallet-gopay",
      }).success
    ).toBe(true);

    expect(
      categoryFormSchema.safeParse({
        name: "Kopi & Nongkrong",
        type: "EXPENSE",
      }).success
    ).toBe(true);
  });

  it("memvalidasi form login dan register sesuai aturan keamanan", () => {
    expect(
      loginFormSchema.safeParse({
        email: "rifky@myfinancial.id",
        password: "Password1",
      }).success
    ).toBe(true);

    expect(
      registerFormSchema.safeParse({
        name: "Rifky Pratama",
        email: "rifky@myfinancial.id",
        password: "weak",
        confirmPassword: "weak",
      }).success
    ).toBe(false);

    expect(
      registerFormSchema.safeParse({
        name: "Rifky Pratama",
        email: "rifky@myfinancial.id",
        password: "Password1",
        confirmPassword: "Password2",
      }).success
    ).toBe(false);

    expect(
      registerFormSchema.safeParse({
        name: "Rifky Pratama",
        email: "rifky@myfinancial.id",
        password: "Password1",
        confirmPassword: "Password1",
      }).success
    ).toBe(true);
  });
});

describe("CurrencyInput Sanitizers", () => {
  it("membersihkan karakter non-angka dan menormalisasi menjadi 2 desimal", () => {
    expect(sanitizeCurrencyInput("Rp 125.000,50")).toBe("125.00");
    expect(sanitizeCurrencyInput("150000.5")).toBe("150000.5");
    expect(normalizeToDecimalString("150000")).toBe("150000.00");
    expect(normalizeToDecimalString("0002500.5")).toBe("2500.50");
  });
});

describe("Mock Data & DashboardSummary Computation", () => {
  it("menghitung ringkasan saldo, pemasukan, pengeluaran, dan arus kas bersih secara presisi", () => {
    const summary = computeDashboardSummary(
      "2026-12",
      INITIAL_MOCK_WALLETS,
      INITIAL_MOCK_CATEGORIES,
      INITIAL_MOCK_TRANSACTIONS
    );

    expect(summary.totalBalance).toBe("28400000.00");
    expect(summary.totalIncome).toBe("12750000.00");
    expect(summary.totalExpense).toBe("5570000.00");
    expect(summary.netCashFlow).toBe("7180000.00");
    expect(summary.recentTransactions).toHaveLength(5);
    expect(summary.expenseByCategory.length).toBeGreaterThan(0);
  });

  it("memetakan ikon kustom dompet dan kategori dengan aman", () => {
    expect(resolveWalletIcon("BANK")).toBe("wallet-bank");
    expect(resolveWalletIcon("EWALLET")).toBe("wallet-ewallet");
    expect(resolveWalletIcon("EWALLET", "wallet-shopeepay")).toBe("wallet-shopeepay");
    expect(resolveWalletIcon("EWALLET", "wallet-gopay")).toBe("wallet-gopay");
    expect(resolveWalletIcon("CASH")).toBe("nav-wallets");
    expect(resolveCategoryIcon("Makanan & Minuman")).toBe("cat-food");
    expect(resolveCategoryIcon("Gaji Bulanan")).toBe("cat-salary");
  });

  it("menghasilkan daftar bulan dinamis lintas pergantian tahun dan menyertakan selectedMonth", () => {
    const months = generateAvailableMonths(
      12,
      new Date(2027, 0, 2),
      "2025-11",
    );
    expect(months[0]?.value).toBe("2027-01");
    expect(months[1]?.value).toBe("2026-12");
    expect(months.some((m) => m.value === "2025-11")).toBe(true);
    expect(months).toHaveLength(13);
  });
});
