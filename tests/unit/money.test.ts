import { describe, expect, it } from "vitest";
import {
  centsToDecimalString,
  decimalStringToCents,
  formatBalanceDisplay,
  formatIDR,
  MASKED_BALANCE_LABEL,
  subtractDecimalStrings,
  sumDecimalStrings,
} from "@/lib/money";

describe("money helper (Decimal precision)", () => {
  it("menjumlahkan 0.10 + 0.20 tepat menjadi 0.30 tanpa galat floating-point", () => {
    expect(sumDecimalStrings(["0.10", "0.20"])).toBe("0.30");
  });

  it("mengurangi saldo secara presisi", () => {
    expect(subtractDecimalStrings("1250000.00", "45500.75")).toBe("1204499.25");
  });

  it("mengonversi bolak-balik string desimal dan sen dengan benar", () => {
    expect(decimalStringToCents("-15000.5")).toBe(-1500050n);
    expect(centsToDecimalString(-1500050n)).toBe("-15000.50");
  });

  it("memformat Rupiah id-ID dengan benar", () => {
    expect(formatIDR("12450000.00")).toBe("Rp 12.450.000");
    expect(formatIDR("-50000.50", true)).toBe("-Rp 50.000,50");
  });

  it("menolak format nominal tidak valid", () => {
    expect(() => decimalStringToCents("12.345")).toThrow();
    expect(() => decimalStringToCents("abc")).toThrow();
  });

  it("menyamarkan nominal saldo saat Privacy Mode aktif dan menampilkannya saat nonaktif", () => {
    expect(formatBalanceDisplay("12450000.00", true)).toBe(MASKED_BALANCE_LABEL);
    expect(formatBalanceDisplay("-50000.00", true)).toBe(MASKED_BALANCE_LABEL);
    expect(formatBalanceDisplay("12450000.00", false)).toBe("Rp 12.450.000");
  });
});
