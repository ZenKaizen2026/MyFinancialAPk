# Changelog

Seluruh perubahan penting pada proyek **MyFinancial** (`MyFinancialAPk`) didokumentasikan pada file ini.

Format mengacu pada [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dan penomoran versi mengikuti [Semantic Versioning](https://semver.org/).

---

## [Unreleased]

### Added
- Fase 5A — Mesin Evaluasi Kesehatan Finansial deterministik (*Rule-Based* tanpa API Key) dan endpoint `GET /api/v1/financial-health` (*Saving Ratio*, *DSR*, *Debt-to-Asset*, *Emergency Fund*, *Liquidity Ratio*, *Early Warning Spending Pace Index*, dan *Goal-Based Planning* `FV`/`PMT`).
- Saldo Minus Selektif per dompet (`allowNegative` & `negativeLimit` opsional pada model `Wallet`) untuk mendukung kasus talangan COD driver tanpa melonggarkan dompet ketat; saldo minus otomatis dihitung sebagai kewajiban jangka pendek pada Net Worth (`GET /api/v1/dashboard/financial-summary`), disertai toggle pengaturan, badge `"Minus · Perlu Pelunasan"`, tombol cepat `"Lunasi Selisih"` di `/wallets`, dan pratinjau saldo adaptif pada `TransactionModal`.
- Backend & REST API v1 Anggaran Bulanan per kategori (`prisma.budget`, `budget.service.ts`, `GET/POST /api/v1/budgets`, `PATCH/DELETE /api/v1/budgets/[id]`) lengkap dengan peringatan mendekati batas (`SAFE` / `WARNING` / `EXCEEDED`).
- Filter transaksi lanjutan server-side pada `GET /api/v1/transactions` (`walletIds`, `categoryIds`, `minAmount`/`maxAmount`, `sortBy`/`sortOrder`, validasi rentang tanggal, serta metadata paginasi `hasNextPage`/`hasPrevPage`).
- File `LICENSE` dengan hak cipta penuh (**All Rights Reserved**) serta bagian lisensi pada `README.md`.
- Fondasi dokumentasi alur kerja repositori (`CONTRIBUTING.md`, `CHANGELOG.md`) serta template Issue dan Pull Request di `.github/`.

---

## [1.0.0] - 2026-12-27

Rilis perdana **MVP v1.0** yang live di produksi (`https://myfinancial-web-hazel.vercel.app`) menggunakan Vercel + Neon PostgreSQL (`sin1`).

### Added
- **Autentikasi & Isolasi Akun:** Register (`/register`), login (`/login`), logout, proteksi rute di `src/middleware.ts`, dukungan Cookie Web & Bearer Token (Better Auth), serta auto-seed 7 kategori bawaan Indonesia.
- **Manajemen Dompet & Kategori:** CRUD dompet (`CASH`, `BANK`, `EWALLET`, `OTHER`) dan kategori (`INCOME`, `EXPENSE`) dengan 24 ikon SVG kustom dan proteksi integritas relasi (`409 CONFLICT`).
- **Transaksi & Dashboard Keuangan:** Pencatatan transaksi dengan presisi `@db.Decimal(15, 2)` + aritmatika `BigInt` sen (`src/lib/money.ts`), halaman `/dashboard`, `/cashflow`, `/expenses`, `/transactions`, `/wallets`, `/categories`, serta dukungan Light & Dark Mode.
- **Landing Page 3D Terisolasi:** Scene 3D prosedural *lazy-loaded* (`HeroScene3D.tsx`) khusus di `/` dengan fallback `.webp` statis dan 0 import 3D di halaman dashboard.
- **REST API v1 & Health Check:** Endpoint `/api/v1/wallets`, `/api/v1/categories`, `/api/v1/transactions`, `/api/v1/dashboard/summary`, serta `GET /api/health` untuk pemantauan koneksi database produksi.
- **Pengujian & CI:** 35 unit test (Vitest) dan workflow GitHub Actions CI (`lint`, `typecheck`, `test`, `build`).

### Security
- Konfigurasi HTTP Security Headers di `next.config.ts` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, dan `HSTS` di produksi).
- Konfigurasi `rateLimit` dan `trustedOrigins` di Better Auth (`src/lib/auth.ts` & `src/lib/security-config.ts`).
- Verifikasi sesi server-side (*defense-in-depth*) pada `src/app/(dashboard)/layout.tsx`.

### Fixed
- Penghapusan nilai fallback `+18%` hardcoded pada halaman Cash Flow ketika data bulan sebelumnya kosong.
- Perbaikan keterbacaan mode gelap pada permukaan akrilik, toast, menu profil, serta responsivitas modal, chart, dan filter bar pada layar mobile.
- Validasi kecocokan `confirmPassword` saat pendaftaran akun dan prompt pembuatan dompet sebelum mencatat transaksi pertama.
