import type { TransactionDTO } from "@/services/transaction.service";

export const UTF8_BOM = "\uFEFF";

const FORMULA_INJECTION_PREFIX = /^[=+\-@\t\r]/;

const TYPE_LABELS_ID: Record<TransactionDTO["type"], string> = {
  INCOME: "Pemasukan",
  EXPENSE: "Pengeluaran",
  TRANSFER: "Transfer",
};

/**
 * Proteksi OWASP CSV Formula Injection (Spreadsheet Injection):
 * Menambahkan prefix kutip tunggal `'` bila sel teks diawali karakter formula
 * (`=`, `+`, `-`, `@`, tab, atau carriage return) agar Google Sheets / Excel
 * tidak mengeksekusi rumus berbahaya saat file dibuka.
 */
export function sanitizeCsvFormula(value: string): string {
  if (!value) return "";
  if (FORMULA_INJECTION_PREFIX.test(value) || FORMULA_INJECTION_PREFIX.test(value.trimStart())) {
    return `'${value}`;
  }
  return value;
}

/**
 * Escaping standar RFC 4180 agar 100% kompatibel dengan Google Sheets & Excel.
 */
export function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatTextCell(value: string | null | undefined): string {
  return escapeCsvCell(sanitizeCsvFormula(value ?? ""));
}

/**
 * Membangun string CSV UTF-8 (dengan BOM) yang langsung rapi saat di-import ke Google Sheets:
 * - Kolom `Tanggal` memakai ISO `YYYY-MM-DD` (otomatis dikenali sebagai Date & bisa di-sort).
 * - Kolom `Nominal (IDR)` memakai angka desimal murni (tanpa "Rp" atau pemisah ribuan)
 *   sehingga rumus `=SUM()` di Google Sheets langsung bekerja tanpa error `#VALUE!`.
 * - Seluruh sel teks diproteksi dari CSV Formula Injection.
 */
export function buildTransactionsCsv(
  transactions: readonly TransactionDTO[],
): string {
  const headers = [
    "Tanggal",
    "Tipe",
    "Kategori",
    "Dompet Asal",
    "Dompet Tujuan",
    "Nominal (IDR)",
    "Catatan",
  ];

  const rows = transactions.map((tx) => {
    const dateIso = tx.date.slice(0, 10);
    const typeLabel = TYPE_LABELS_ID[tx.type] ?? tx.type;
    const categoryLabel = tx.type === "TRANSFER" ? "Transfer" : tx.categoryName;
    const toWalletLabel = tx.toWalletName ?? "";
    // Nominal sudah tervalidasi sebagai string desimal non-negatif (mis. "150000.00")
    const numericAmount = escapeCsvCell(tx.amount);

    return [
      escapeCsvCell(dateIso),
      formatTextCell(typeLabel),
      formatTextCell(categoryLabel),
      formatTextCell(tx.walletName),
      formatTextCell(toWalletLabel),
      numericAmount,
      formatTextCell(tx.note),
    ].join(",");
  });

  return `${UTF8_BOM}${[headers.join(","), ...rows].join("\r\n")}\r\n`;
}
