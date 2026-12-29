import { describe, expect, it } from "vitest";
import {
  createCategorySchema,
  createTransactionSchema,
  createWalletSchema,
  dashboardMonthSchema,
  loginSchema,
  registerSchema,
  transactionFilterSchema,
  updateCategorySchema,
  updateTransactionSchema,
  updateWalletSchema,
} from "@/lib/validations";

describe("Zod validation schemas", () => {
  describe("auth.schema", () => {
    it("menerima payload register & login yang valid", () => {
      const reg = registerSchema.parse({
        name: "Rifky Pratama",
        email: "RIFKY@Example.com",
        password: "Password123!",
      });
      expect(reg.email).toBe("rifky@example.com");

      const login = loginSchema.parse({
        email: "rifky@example.com",
        password: "Password123!",
      });
      expect(login.email).toBe("rifky@example.com");
    });

    it("menolak password terlalu pendek dan email tidak valid", () => {
      expect(() =>
        registerSchema.parse({ name: "A", email: "bukan-email", password: "123" }),
      ).toThrow();
    });
  });

  describe("wallet.schema", () => {
    it("menerima dompet valid dengan saldo awal desimal non-negatif", () => {
      const parsed = createWalletSchema.parse({
        name: "BCA Utama",
        type: "BANK",
        initialBalance: "1500000.50",
        color: "#2563EB",
      });
      expect(parsed.currency).toBe("IDR");
      expect(parsed.initialBalance).toBe("1500000.50");
    });

    it("menolak saldo awal negatif atau lebih dari 2 digit desimal", () => {
      expect(() =>
        createWalletSchema.parse({
          name: "Tunai",
          type: "CASH",
          initialBalance: "-100.00",
        }),
      ).toThrow();

      expect(() =>
        createWalletSchema.parse({
          name: "Tunai",
          type: "CASH",
          initialBalance: "100.123",
        }),
      ).toThrow();
    });

    it("menolak updateWallet kosong tanpa field", () => {
      expect(() => updateWalletSchema.parse({})).toThrow();
    });
  });

  describe("category.schema", () => {
    it("menerima kategori valid dan menolak update kosong", () => {
      const parsed = createCategorySchema.parse({
        name: "Kopi",
        type: "EXPENSE",
        color: "#8B5CF6",
      });
      expect(parsed.name).toBe("Kopi");
      expect(() => updateCategorySchema.parse({})).toThrow();
    });
  });

  describe("transaction.schema", () => {
    it("menerima transaksi dengan nominal string desimal positif", () => {
      const parsed = createTransactionSchema.parse({
        walletId: "w1",
        categoryId: "c1",
        type: "EXPENSE",
        amount: "150000.00",
        date: "2026-12-08T12:30:00.000Z",
        note: "Makan siang",
      });
      expect(parsed.amount).toBe("150000.00");
    });

    it("menolak nominal 0, negatif, atau bukan angka desimal", () => {
      for (const badAmount of ["0", "0.00", "-5000", "12.345", "abc", ""]) {
        expect(() =>
          createTransactionSchema.parse({
            walletId: "w1",
            categoryId: "c1",
            type: "EXPENSE",
            amount: badAmount,
            date: "2026-12-08",
          }),
        ).toThrow();
      }
    });

    it("memvalidasi filter paginasi dan bulan dashboard", () => {
      const filter = transactionFilterSchema.parse({
        from: "2026-12-01",
        to: "2026-12-31",
        page: "2",
        limit: "10",
      });
      expect(filter.page).toBe(2);
      expect(filter.limit).toBe(10);
      expect(filter.sortBy).toBe("date");
      expect(filter.sortOrder).toBe("desc");

      expect(dashboardMonthSchema.parse("2026-12")).toBe("2026-12");
      expect(() => dashboardMonthSchema.parse("2026-13")).toThrow();
      expect(() => updateTransactionSchema.parse({})).toThrow();
    });

    it("memvalidasi filter lanjutan multi-dompet, multi-kategori, rentang nominal, dan sort", () => {
      const parsed = transactionFilterSchema.parse({
        walletIds: "w1, w2, w1",
        categoryIds: ["c1", "c2,c3"],
        minAmount: "50000.00",
        maxAmount: "250000.00",
        sortBy: "amount",
        sortOrder: "asc",
      });
      expect(parsed.walletIds).toEqual(["w1", "w2"]);
      expect(parsed.categoryIds).toEqual(["c1", "c2", "c3"]);
      expect(parsed.sortBy).toBe("amount");
      expect(parsed.sortOrder).toBe("asc");

      // Tolak rentang tanggal terbalik (from > to)
      expect(() =>
        transactionFilterSchema.parse({
          from: "2026-12-31",
          to: "2026-12-01",
        }),
      ).toThrow();

      // Tolak rentang nominal terbalik (minAmount > maxAmount)
      expect(() =>
        transactionFilterSchema.parse({
          minAmount: "500000.00",
          maxAmount: "100000.00",
        }),
      ).toThrow();

      // Tolak lebih dari 20 ID dompet dalam satu request
      const tooMany = Array.from({ length: 21 }, (_, idx) => `w-${idx}`).join(",");
      expect(() =>
        transactionFilterSchema.parse({ walletIds: tooMany }),
      ).toThrow();
    });
  });
});
