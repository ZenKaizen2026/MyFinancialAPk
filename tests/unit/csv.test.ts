import { TransactionType } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  buildTransactionsCsv,
  escapeCsvCell,
  sanitizeCsvFormula,
  UTF8_BOM,
} from "@/lib/csv";
import type { TransactionDTO } from "@/services/transaction.service";

const SAMPLE_TX: TransactionDTO[] = [
  {
    id: "tx-1",
    walletId: "w-1",
    walletName: "BCA Utama",
    toWalletId: null,
    toWalletName: null,
    categoryId: "c-1",
    categoryName: "Gaji",
    categoryColor: "#236D64",
    categoryIcon: "cat-salary",
    transferGroupId: null,
    type: TransactionType.INCOME,
    amount: "5000000.00",
    date: "2026-12-28T10:00:00.000Z",
    note: "Gaji bulanan, bonus \"Desember\"",
    createdAt: "2026-12-28T10:00:00.000Z",
  },
  {
    id: "tx-2",
    walletId: "w-1",
    walletName: "Wallet Shopee",
    toWalletId: "w-2",
    toWalletName: "Tunai",
    categoryId: null,
    categoryName: "Transfer",
    categoryColor: null,
    categoryIcon: null,
    transferGroupId: "grp-1",
    type: TransactionType.TRANSFER,
    amount: "51000.00",
    date: "2026-12-29T12:00:00.000Z",
    note: "=CMD|' /C calc'!A0",
    createdAt: "2026-12-29T12:00:00.000Z",
  },
];

describe("CSV Export Utility (Google Sheets & OWASP CSV Injection Protection)", () => {
  it("menetralkan seluruh prefix berbahaya CSV Formula Injection (=, +, -, @, tab, CR)", () => {
    expect(sanitizeCsvFormula("=SUM(A1:A10)")).toBe("'=SUM(A1:A10)");
    expect(sanitizeCsvFormula("+1+1")).toBe("'+1+1");
    expect(sanitizeCsvFormula("-2+3")).toBe("'-2+3");
    expect(sanitizeCsvFormula("@IMPORTXML(A1)")).toBe("'@IMPORTXML(A1)");
    expect(sanitizeCsvFormula("\t=1+1")).toBe("'\t=1+1");
    expect(sanitizeCsvFormula("   =HYPERLINK(\"http://evil\")")).toBe(
      "'   =HYPERLINK(\"http://evil\")",
    );
    expect(sanitizeCsvFormula("Makan siang nasi padang")).toBe(
      "Makan siang nasi padang",
    );
  });

  it("melakukan escaping RFC 4180 untuk koma, tanda kutip ganda, dan baris baru", () => {
    expect(escapeCsvCell("Nasi, ayam")).toBe('"Nasi, ayam"');
    expect(escapeCsvCell('Kopi "Susu"')).toBe('"Kopi ""Susu"""');
    expect(escapeCsvCell("Baris 1\nBaris 2")).toBe('"Baris 1\nBaris 2"');
  });

  it("menghasilkan CSV UTF-8 BOM kompatibel Google Sheets (tanggal ISO, nominal numerik murni, catatan aman)", () => {
    const csv = buildTransactionsCsv(SAMPLE_TX);

    expect(csv.startsWith(UTF8_BOM)).toBe(true);
    const lines = csv.slice(UTF8_BOM.length).trimEnd().split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(
      "Tanggal,Tipe,Kategori,Dompet Asal,Dompet Tujuan,Nominal (IDR),Catatan",
    );
    expect(lines[1]).toBe(
      '2026-12-28,Pemasukan,Gaji,BCA Utama,,5000000.00,"Gaji bulanan, bonus ""Desember"""',
    );
    expect(lines[2]).toBe(
      "2026-12-29,Transfer,Transfer,Wallet Shopee,Tunai,51000.00,'=CMD|' /C calc'!A0",
    );
  });
});
