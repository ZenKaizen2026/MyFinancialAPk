import { Prisma, TransactionType, WalletType } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ServiceError } from "@/lib/service-error";

const mockPrisma = vi.hoisted(() => ({
  wallet: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  transaction: {
    groupBy: vi.fn(),
    count: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  deleteWallet,
  getWalletById,
  listWallets,
  updateWallet,
} from "@/services/wallet.service";

describe("wallet.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("menghitung currentBalance secara presisi dengan Decimal (initial + INCOME - EXPENSE)", async () => {
    mockPrisma.wallet.findMany.mockResolvedValue([
      {
        id: "w-1",
        userId: "user-a",
        name: "BCA Utama",
        type: WalletType.BANK,
        initialBalance: new Prisma.Decimal("1000000.10"),
        currency: "IDR",
        color: "#2563EB",
        icon: "landmark",
        createdAt: new Date("2026-12-01T00:00:00.000Z"),
        updatedAt: new Date("2026-12-01T00:00:00.000Z"),
      },
    ]);

    mockPrisma.transaction.groupBy.mockResolvedValue([
      {
        walletId: "w-1",
        type: TransactionType.INCOME,
        _sum: { amount: new Prisma.Decimal("250000.20") },
      },
      {
        walletId: "w-1",
        type: TransactionType.EXPENSE,
        _sum: { amount: new Prisma.Decimal("45500.05") },
      },
    ]);

    const wallets = await listWallets("user-a");
    expect(wallets).toHaveLength(1);
    expect(wallets[0]?.initialBalance).toBe("1000000.10");
    // 1000000.10 + 250000.20 - 45500.05 = 1204500.25
    expect(wallets[0]?.currentBalance).toBe("1204500.25");
    expect(mockPrisma.wallet.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user-a" } }),
    );
  });

  it("menolak hapus dompet dengan 409 CONFLICT jika masih memiliki transaksi terkait", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue({ id: "w-1" });
    mockPrisma.transaction.count.mockResolvedValue(3);

    await expect(deleteWallet("user-a", "w-1")).rejects.toMatchObject({
      code: "CONFLICT",
      status: 409,
    });
    expect(mockPrisma.wallet.delete).not.toHaveBeenCalled();
  });

  it("mengizinkan hapus dompet jika tidak ada transaksi terkait", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue({ id: "w-empty" });
    mockPrisma.transaction.count.mockResolvedValue(0);
    mockPrisma.wallet.delete.mockResolvedValue({ id: "w-empty" });

    const res = await deleteWallet("user-a", "w-empty");
    expect(res).toEqual({ deletedId: "w-empty" });
    expect(mockPrisma.wallet.delete).toHaveBeenCalledWith({ where: { id: "w-empty" } });
  });

  it("anti-IDOR: User A tidak bisa akses, ubah, atau hapus dompet milik User B", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue(null);

    await expect(getWalletById("user-a", "wallet-milik-user-b")).rejects.toBeInstanceOf(
      ServiceError,
    );
    await expect(getWalletById("user-a", "wallet-milik-user-b")).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });

    await expect(
      updateWallet("user-a", "wallet-milik-user-b", { name: "Dibajak" }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });

    await expect(deleteWallet("user-a", "wallet-milik-user-b")).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });

    expect(mockPrisma.wallet.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "wallet-milik-user-b", userId: "user-a" },
      }),
    );
  });
});
