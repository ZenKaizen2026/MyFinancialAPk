import {
  Prisma,
  TransactionType,
  WalletClassification,
} from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockPrisma = vi.hoisted(() => {
  const client = {
    wallet: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    category: {
      findFirst: vi.fn(),
    },
    transaction: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  return client;
});

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  createTransaction,
  deleteTransaction,
  getTransactionById,
  listTransactions,
  updateTransaction,
} from "@/services/transaction.service";

describe("transaction.service (Atomic & Lightweight Double-Entry)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(
      async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => fn(mockPrisma),
    );
  });

  it("membuat transaksi EXPENSE secara atomik dan mengurangi saldo dompet ASSET", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue({
      id: "w-a",
      classification: WalletClassification.ASSET,
      currentBalance: new Prisma.Decimal("500000.00"),
    });
    mockPrisma.category.findFirst.mockResolvedValue({
      id: "c-exp",
      type: TransactionType.EXPENSE,
    });
    mockPrisma.wallet.update.mockResolvedValue({});
    mockPrisma.transaction.create.mockResolvedValue({
      id: "tx-1",
      walletId: "w-a",
      toWalletId: null,
      categoryId: "c-exp",
      type: TransactionType.EXPENSE,
      amount: new Prisma.Decimal("75000.50"),
      date: new Date("2026-12-10T10:00:00.000Z"),
      note: "Makan siang",
      createdAt: new Date("2026-12-10T10:00:00.000Z"),
      wallet: { name: "GoPay" },
      toWallet: null,
      category: { name: "Makanan & Minuman", color: "#E5484D", icon: "cat-food" },
    });

    const tx = await createTransaction("user-a", {
      walletId: "w-a",
      categoryId: "c-exp",
      type: "EXPENSE",
      amount: "75000.5",
      date: "2026-12-10T10:00:00.000Z",
      note: "Makan siang",
    });

    expect(tx.amount).toBe("75000.50");
    expect(mockPrisma.wallet.update).toHaveBeenCalledWith({
      where: { id: "w-a" },
      data: { currentBalance: new Prisma.Decimal("424999.50") },
    });
  });

  it("menolak EXPENSE atau TRANSFER jika saldo dompet ASSET tidak mencukupi (anti-minus)", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue({
      id: "w-a",
      classification: WalletClassification.ASSET,
      currentBalance: new Prisma.Decimal("50000.00"),
    });
    mockPrisma.category.findFirst.mockResolvedValue({
      id: "c-exp",
      type: TransactionType.EXPENSE,
    });

    await expect(
      createTransaction("user-a", {
        walletId: "w-a",
        categoryId: "c-exp",
        type: "EXPENSE",
        amount: "75000.00",
        date: "2026-12-10",
      }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });
    expect(mockPrisma.wallet.update).not.toHaveBeenCalled();
    expect(mockPrisma.transaction.create).not.toHaveBeenCalled();
  });

  it("memproses TRANSFER antar ASSET (menabung): sumber berkurang, tujuan bertambah atomik", async () => {
    mockPrisma.wallet.findFirst
      .mockResolvedValueOnce({
        id: "w-bank",
        classification: WalletClassification.ASSET,
        currentBalance: new Prisma.Decimal("2000000.00"),
      })
      .mockResolvedValueOnce({
        id: "w-saving",
        classification: WalletClassification.ASSET,
        currentBalance: new Prisma.Decimal("0.00"),
      });
    mockPrisma.wallet.update.mockResolvedValue({});
    mockPrisma.transaction.create.mockResolvedValue({
      id: "tx-trf-1",
      walletId: "w-bank",
      toWalletId: "w-saving",
      categoryId: null,
      type: TransactionType.TRANSFER,
      amount: new Prisma.Decimal("500000.00"),
      date: new Date("2026-12-12T10:00:00.000Z"),
      note: "Nabung Dana Darurat",
      createdAt: new Date("2026-12-12T10:00:00.000Z"),
      wallet: { name: "BCA Utama" },
      toWallet: { name: "Dana Darurat" },
      category: null,
    });

    const res = await createTransaction("user-a", {
      walletId: "w-bank",
      toWalletId: "w-saving",
      type: "TRANSFER",
      amount: "500000.00",
      date: "2026-12-12T10:00:00.000Z",
      note: "Nabung Dana Darurat",
    });

    expect(res.type).toBe(TransactionType.TRANSFER);
    expect(res.toWalletId).toBe("w-saving");
    expect(res.categoryId).toBeNull();
    expect(mockPrisma.wallet.update).toHaveBeenCalledWith({
      where: { id: "w-bank" },
      data: { currentBalance: new Prisma.Decimal("1500000.00") },
    });
    expect(mockPrisma.wallet.update).toHaveBeenCalledWith({
      where: { id: "w-saving" },
      data: { currentBalance: new Prisma.Decimal("500000.00") },
    });
  });

  it("memproses TRANSFER bayar cicilan (ASSET -> LIABILITY): saldo aset & liabilitas sama-sama berkurang", async () => {
    mockPrisma.wallet.findFirst
      .mockResolvedValueOnce({
        id: "w-bank",
        classification: WalletClassification.ASSET,
        currentBalance: new Prisma.Decimal("3000000.00"),
      })
      .mockResolvedValueOnce({
        id: "w-cc",
        classification: WalletClassification.LIABILITY,
        currentBalance: new Prisma.Decimal("1200000.00"),
      });
    mockPrisma.wallet.update.mockResolvedValue({});
    mockPrisma.transaction.create.mockResolvedValue({
      id: "tx-trf-debt",
      walletId: "w-bank",
      toWalletId: "w-cc",
      categoryId: null,
      type: TransactionType.TRANSFER,
      amount: new Prisma.Decimal("700000.00"),
      date: new Date("2026-12-15T10:00:00.000Z"),
      note: "Bayar cicilan kartu kredit",
      createdAt: new Date("2026-12-15T10:00:00.000Z"),
      wallet: { name: "BCA Utama" },
      toWallet: { name: "Kartu Kredit" },
      category: null,
    });

    await createTransaction("user-a", {
      walletId: "w-bank",
      toWalletId: "w-cc",
      type: "TRANSFER",
      amount: "700000.00",
      date: "2026-12-15",
    });

    expect(mockPrisma.wallet.update).toHaveBeenCalledWith({
      where: { id: "w-bank" },
      data: { currentBalance: new Prisma.Decimal("2300000.00") },
    });
    expect(mockPrisma.wallet.update).toHaveBeenCalledWith({
      where: { id: "w-cc" },
      data: { currentBalance: new Prisma.Decimal("500000.00") },
    });
  });

  it("melakukan rollback saldo atomik saat updateTransaction mengubah nominal TRANSFER", async () => {
    mockPrisma.transaction.findFirst.mockResolvedValue({
      id: "tx-trf-1",
      userId: "user-a",
      walletId: "w-bank",
      toWalletId: "w-saving",
      categoryId: null,
      type: TransactionType.TRANSFER,
      amount: new Prisma.Decimal("500000.00"),
      date: new Date("2026-12-12T10:00:00.000Z"),
      note: "Nabung",
    });
    mockPrisma.wallet.findMany.mockResolvedValue([
      {
        id: "w-bank",
        classification: WalletClassification.ASSET,
        currentBalance: new Prisma.Decimal("1500000.00"),
      },
      {
        id: "w-saving",
        classification: WalletClassification.ASSET,
        currentBalance: new Prisma.Decimal("500000.00"),
      },
    ]);
    mockPrisma.wallet.update.mockResolvedValue({});
    mockPrisma.transaction.update.mockResolvedValue({
      id: "tx-trf-1",
      walletId: "w-bank",
      toWalletId: "w-saving",
      categoryId: null,
      type: TransactionType.TRANSFER,
      amount: new Prisma.Decimal("800000.00"),
      date: new Date("2026-12-12T10:00:00.000Z"),
      note: "Nabung",
      createdAt: new Date("2026-12-12T10:00:00.000Z"),
      wallet: { name: "BCA Utama" },
      toWallet: { name: "Dana Darurat" },
      category: null,
    });

    const updated = await updateTransaction("user-a", "tx-trf-1", {
      amount: "800000.00",
    });

    expect(updated.amount).toBe("800000.00");
    // Rollback +500k lalu -800k => net -300k => 1.500.000 - 300.000 = 1.200.000
    expect(mockPrisma.wallet.update).toHaveBeenCalledWith({
      where: { id: "w-bank" },
      data: { currentBalance: new Prisma.Decimal("1200000.00") },
    });
    // Rollback -500k lalu +800k => net +300k => 500.000 + 300.000 = 800.000
    expect(mockPrisma.wallet.update).toHaveBeenCalledWith({
      where: { id: "w-saving" },
      data: { currentBalance: new Prisma.Decimal("800000.00") },
    });
  });

  it("melakukan rollback saldo atomik saat deleteTransaction menghapus TRANSFER", async () => {
    mockPrisma.transaction.findFirst.mockResolvedValue({
      id: "tx-trf-1",
      userId: "user-a",
      walletId: "w-bank",
      toWalletId: "w-saving",
      categoryId: null,
      type: TransactionType.TRANSFER,
      amount: new Prisma.Decimal("500000.00"),
    });
    mockPrisma.wallet.findMany.mockResolvedValue([
      {
        id: "w-bank",
        classification: WalletClassification.ASSET,
        currentBalance: new Prisma.Decimal("1500000.00"),
      },
      {
        id: "w-saving",
        classification: WalletClassification.ASSET,
        currentBalance: new Prisma.Decimal("500000.00"),
      },
    ]);
    mockPrisma.wallet.update.mockResolvedValue({});
    mockPrisma.transaction.delete.mockResolvedValue({});

    const res = await deleteTransaction("user-a", "tx-trf-1");
    expect(res).toEqual({ deletedId: "tx-trf-1" });
    expect(mockPrisma.wallet.update).toHaveBeenCalledWith({
      where: { id: "w-bank" },
      data: { currentBalance: new Prisma.Decimal("2000000.00") },
    });
    expect(mockPrisma.wallet.update).toHaveBeenCalledWith({
      where: { id: "w-saving" },
      data: { currentBalance: new Prisma.Decimal("0.00") },
    });
  });

  it("menolak 400 VALIDATION_ERROR jika tipe kategori tidak cocok dengan tipe transaksi", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue({
      id: "w-a",
      classification: WalletClassification.ASSET,
      currentBalance: new Prisma.Decimal("500000.00"),
    });
    mockPrisma.category.findFirst.mockResolvedValue({
      id: "c-inc",
      type: TransactionType.INCOME,
    });

    await expect(
      createTransaction("user-a", {
        walletId: "w-a",
        categoryId: "c-inc",
        type: "EXPENSE",
        amount: "50000.00",
        date: "2026-12-10",
      }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });
    expect(mockPrisma.transaction.create).not.toHaveBeenCalled();
  });

  it("anti-IDOR: User A tidak bisa membaca, mengubah, atau menghapus transaksi User B", async () => {
    mockPrisma.transaction.findFirst.mockResolvedValue(null);

    await expect(getTransactionById("user-a", "tx-milik-user-b")).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
    await expect(
      updateTransaction("user-a", "tx-milik-user-b", { note: "Edit ilegal" }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
    await expect(deleteTransaction("user-a", "tx-milik-user-b")).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });

  it("mengembalikan metadata paginasi yang akurat pada listTransactions", async () => {
    mockPrisma.transaction.findMany.mockResolvedValue([]);
    mockPrisma.transaction.count.mockResolvedValue(25);

    const res = await listTransactions("user-a", {
      from: "2026-12-01",
      to: "2026-12-31",
      type: "EXPENSE",
      search: "kopi",
      page: 2,
      limit: 10,
    });

    expect(res.meta).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: true,
    });
  });

  it("menerapkan filter lanjutan multi-dompet, multi-kategori, rentang nominal, dan sort pada listTransactions", async () => {
    mockPrisma.transaction.findMany.mockResolvedValue([]);
    mockPrisma.transaction.count.mockResolvedValue(4);

    const res = await listTransactions("user-a", {
      walletIds: ["w-bank", "w-ewallet"],
      categoryIds: ["c-food", "c-transport"],
      minAmount: "50000.00",
      maxAmount: "200000.00",
      sortBy: "amount",
      sortOrder: "asc",
      page: 1,
      limit: 10,
    });

    expect(res.meta).toEqual({
      page: 1,
      limit: 10,
      total: 4,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });

    expect(mockPrisma.transaction.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: "user-a",
          OR: [
            { walletId: { in: ["w-bank", "w-ewallet"] } },
            { toWalletId: { in: ["w-bank", "w-ewallet"] } },
          ],
          categoryId: { in: ["c-food", "c-transport"] },
          amount: {
            gte: new Prisma.Decimal("50000.00"),
            lte: new Prisma.Decimal("200000.00"),
          },
        }),
        orderBy: [{ amount: "asc" }, { date: "desc" }, { createdAt: "desc" }],
        skip: 0,
        take: 10,
      }),
    );
  });
});
