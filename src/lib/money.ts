/**
 * Helper nominal uang aman (tanpa aritmatika floating-point mentah).
 * Semua nilai nominal dari API/Prisma diterima dalam bentuk string desimal,
 * misal "150000.00", lalu dikonversi ke satuan sen (BigInt) untuk perhitungan akurat.
 */

const DECIMAL_PATTERN = /^-?\d+(?:\.\d{1,2})?$/;

/**
 * Mengonversi string desimal (mis. "150000.50") menjadi satuan sen BigInt (15000050n).
 */
export function decimalStringToCents(value: string): bigint {
  const trimmed = value.trim();
  if (!DECIMAL_PATTERN.test(trimmed)) {
    throw new Error(`Format nominal desimal tidak valid: "${value}"`);
  }

  const isNegative = trimmed.startsWith("-");
  const unsigned = isNegative ? trimmed.slice(1) : trimmed;
  const [wholePart = "0", fracPart = ""] = unsigned.split(".");
  const paddedFrac = fracPart.padEnd(2, "0").slice(0, 2);
  const cents = BigInt(wholePart) * 100n + BigInt(paddedFrac);
  return isNegative ? -cents : cents;
}

/**
 * Mengonversi satuan sen BigInt kembali menjadi string desimal 2 digit (mis. "150000.50").
 */
export function centsToDecimalString(cents: bigint): string {
  const isNegative = cents < 0n;
  const abs = isNegative ? -cents : cents;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, "0");
  return `${isNegative ? "-" : ""}${whole.toString()}.${frac}`;
}

/**
 * Menjumlahkan daftar string desimal dengan presisi eksak (tanpa error 0.1 + 0.2).
 */
export function sumDecimalStrings(values: readonly string[]): string {
  const totalCents = values.reduce((acc, v) => acc + decimalStringToCents(v), 0n);
  return centsToDecimalString(totalCents);
}

/**
 * Mengurangi dua string desimal (a - b) dengan presisi eksak.
 */
export function subtractDecimalStrings(a: string, b: string): string {
  return centsToDecimalString(decimalStringToCents(a) - decimalStringToCents(b));
}

/**
 * Memformat string desimal menjadi tampilan Rupiah (id-ID), mis. "Rp 1.250.000".
 */
export function formatIDR(decimalString: string, showDecimals = false): string {
  const cents = decimalStringToCents(decimalString);
  const isNegative = cents < 0n;
  const abs = isNegative ? -cents : cents;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, "0");

  const formattedWhole = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const sign = isNegative ? "-" : "";
  return showDecimals
    ? `${sign}Rp ${formattedWhole},${frac}`
    : `${sign}Rp ${formattedWhole}`;
}

export const MASKED_BALANCE_LABEL = "Rp ••••••••";

/**
 * Memformat nominal saldo dengan dukungan Privacy Mode (sembunyikan/tampilkan saldo).
 */
export function formatBalanceDisplay(
  decimalString: string,
  isHidden: boolean,
  showDecimals = false,
): string {
  if (isHidden) {
    return MASKED_BALANCE_LABEL;
  }
  return formatIDR(decimalString, showDecimals);
}
