import {
  AssetLiquidity,
  Prisma,
  WalletClassification,
  WalletType,
} from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSavingGoalSchema } from "@/lib/validations";

const mockPrisma = vi.hoisted(() => ({
  wallet: {
    findFirst: vi.fn(),
    create: vi.fn(),
  },
  savingGoal: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import { createSavingGoal, listSavingGoals } from "@/services/saving-goal.service";

describe("saving-goal.service (Opsi A — Dedicated Wallet)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(
      async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => fn(mockPrisma),
    );
  });

  it("membuat SavingGoal dengan dompet ASSET baru secara atomik (default CASH_LIQUID & saldo 0)", async () => {
    // Cek duplikat nama -> null (belum dipakai)
    mockPrisma.wallet.findFirst.mockResolvedValue(null);
    mockPrisma.wallet.create.mockResolvedValue({ id: "w-new-goal" });
    mockPrisma.savingGoal.create.mockResolvedValue({
      id: "goal-1",
      walletId: "w-new-goal",
      name: "Dana Darurat",
      targetAmount: new Prisma.Decimal("10000000.00"),
      deadline: null,
      icon: "wallet-bank",
      color: "#2C7F75",
      createdAt: new Date("2026-12-28T00:00:00.000Z"),
      wallet: {
        name: "Tabungan Dana Darurat",
        currentBalance: new Prisma.Decimal("0.00"),
      },
    });

    const parsed = createSavingGoalSchema.parse({
      name: "Dana Darurat",
      targetAmount: "10000000.00",
      newWallet: {
        name: "Tabungan Dana Darurat",
      },
    });

    const goal = await createSavingGoal("user-a", parsed);

    expect(goal.walletId).toBe("w-new-goal");
    expect(goal.currentAmount).toBe("0.00");
    expect(goal.progressPercentage).toBe(0);
    expect(mockPrisma.wallet.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-a",
          name: "Tabungan Dana Darurat",
          type: WalletType.BANK,
          classification: WalletClassification.ASSET,
          liquidityTier: AssetLiquidity.CASH_LIQUID,
          initialBalance: new Prisma.Decimal("0.00"),
          currentBalance: new Prisma.Decimal("0.00"),
        }),
      }),
    );
  });

  it("menolak pembuatan dompet baru untuk SavingGoal jika nama sudah ada (case-insensitive)", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue({ id: "w-dup" });

    const parsed = createSavingGoalSchema.parse({
      name: "Dana Darurat",
      targetAmount: "5000000.00",
      newWallet: {
        name: "tabungan dana darurat",
      },
    });

    await expect(createSavingGoal("user-a", parsed)).rejects.toMatchObject({
      code: "CONFLICT",
      status: 409,
    });
    expect(mockPrisma.wallet.create).not.toHaveBeenCalled();
    expect(mockPrisma.savingGoal.create).not.toHaveBeenCalled();
  });

  it("menolak menghubungkan SavingGoal ke dompet LIABILITY atau dompet yang sudah terikat goal lain", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValueOnce({
      id: "w-cc",
      classification: WalletClassification.LIABILITY,
      savingGoal: null,
    });

    await expect(
      createSavingGoal("user-a", {
        name: "Liburan",
        targetAmount: "3000000.00",
        walletId: "w-cc",
      }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });

    mockPrisma.wallet.findFirst.mockResolvedValueOnce({
      id: "w-used",
      classification: WalletClassification.ASSET,
      savingGoal: { id: "goal-existing" },
    });

    await expect(
      createSavingGoal("user-a", {
        name: "Liburan",
        targetAmount: "3000000.00",
        walletId: "w-used",
      }),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      status: 409,
    });
  });

  it("menghitung progressPercentage SavingGoal secara akurat dari saldo aktual dompet", async () => {
    mockPrisma.savingGoal.findMany.mockResolvedValue([
      {
        id: "goal-1",
        walletId: "w-saving",
        name: "Dana Darurat",
        targetAmount: new Prisma.Decimal("10000000.00"),
        deadline: null,
        icon: null,
        color: null,
        createdAt: new Date("2026-12-28T00:00:00.000Z"),
        wallet: {
          name: "Kantong Dana Darurat",
          currentBalance: new Prisma.Decimal("2500000.00"),
        },
      },
    ]);

    const goals = await listSavingGoals("user-a");
    expect(goals).toHaveLength(1);
    expect(goals[0]?.currentAmount).toBe("2500000.00");
    expect(goals[0]?.progressPercentage).toBe(25);
  });
});
