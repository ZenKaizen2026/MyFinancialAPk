import {
  AssetLiquidity,
  Prisma,
  WalletClassification,
  WalletType,
} from "@prisma/client";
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
    count: vi.fn(),
  },
  savingGoal: {
    findUnique: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  createWallet,
  deleteWallet,
  getWalletById,
  listWallets,
  updateWallet,
} from "@/services/wallet.service";

describe("wallet.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("mengembalikan daftar dompet lengkap dengan klasifikasi, likuiditas, dan currentBalance presisi", async () => {
    mockPrisma.wallet.findMany.mockResolvedValue([
      {
        id: "w-1",
        userId: "user-a",
        name: "BCA Utama",
        type: WalletType.BANK,
        classification: WalletClassification.ASSET,
        liquidityTier: AssetLiquidity.CASH_LIQUID,
        initialBalance: new Prisma.Decimal("1000000.10"),
        currentBalance: new Prisma.Decimal("1204500.25"),
        currency: "IDR",
        color: "#2563EB",
        icon: "wallet-bank",
        createdAt: new Date("2026-12-01T00:00:00.000Z"),
        updatedAt: new Date("2026-12-01T00:00:00.000Z"),
      },
    ]);

    const wallets = await listWallets("user-a");
    expect(wallets).toHaveLength(1);
    expect(wallets[0]?.initialBalance).toBe("1000000.10");
    expect(wallets[0]?.currentBalance).toBe("1204500.25");
    expect(wallets[0]?.classification).toBe(WalletClassification.ASSET);
    expect(wallets[0]?.liquidityTier).toBe(AssetLiquidity.CASH_LIQUID);
    expect(mockPrisma.wallet.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user-a" } }),
    );
  });

  it("menolak pembuatan dompet jika nama sudah dipakai secara case-insensitive (409 CONFLICT)", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue({ id: "w-existing" });

    await expect(
      createWallet("user-a", {
        name: "bca utama",
        type: "BANK",
        classification: "ASSET",
        initialBalance: "0.00",
        currency: "IDR",
      }),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      status: 409,
    });
    expect(mockPrisma.wallet.create).not.toHaveBeenCalled();
  });

  it("menolak hapus dompet dengan 409 CONFLICT jika masih memiliki transaksi terkait", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue({ id: "w-1" });
    mockPrisma.transaction.count.mockResolvedValue(3);
    mockPrisma.savingGoal.findUnique.mockResolvedValue(null);

    await expect(deleteWallet("user-a", "w-1")).rejects.toMatchObject({
      code: "CONFLICT",
      status: 409,
    });
    expect(mockPrisma.wallet.delete).not.toHaveBeenCalled();
  });

  it("menolak hapus dompet dengan 409 CONFLICT jika masih terhubung ke SavingGoal", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue({ id: "w-goal" });
    mockPrisma.transaction.count.mockResolvedValue(0);
    mockPrisma.savingGoal.findUnique.mockResolvedValue({ id: "goal-1" });

    await expect(deleteWallet("user-a", "w-goal")).rejects.toMatchObject({
      code: "CONFLICT",
      status: 409,
    });
    expect(mockPrisma.wallet.delete).not.toHaveBeenCalled();
  });

  it("mengizinkan hapus dompet jika tidak ada transaksi maupun SavingGoal terkait", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue({ id: "w-empty" });
    mockPrisma.transaction.count.mockResolvedValue(0);
    mockPrisma.savingGoal.findUnique.mockResolvedValue(null);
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
  });
});
