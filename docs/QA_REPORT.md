# Laporan QA — Putaran 1

> **Tanggal Audit:** 2026-12-24
> **Branch yang Diaudit:** `chore/qa` (berbasis `feat/integration` = `feat/backend` + `feat/frontend`)
> **Pemilik Laporan:** QA & Reviewer (`T07` & `T08`)

**Verdict:** **LOLOS**

---

## Ringkasan Hasil

| Pemeriksaan | Hasil | Detail Bukti |
|---|---|---|
| Build Bersih & Migrasi DB | **LOLOS** | Docker PostgreSQL 16 (`localhost:5433`) Healthy, migrasi `20261224041522_init` & `db:seed` sukses, `npm run build` hijau (17 rute + Middleware). |
| TypeScript (`strict`) & ESLint | **LOLOS** | `npm run typecheck` (`tsc --noEmit`) **0 error**; `npm run lint` **0 warning / 0 error**; 0 penggunaan `any` eksplisit di `src/`. |
| Unit & Service Tests (Vitest) | **LOLOS** | **6 file, 31/31 tes lulus** (`money`, `validations`, `frontend-validations`, `wallet.service`, `transaction.service`, `dashboard.service`). |
| Uji E2E Nyata (PostgreSQL + HTTP) | **LOLOS** | **6/6 skenario DB lulus** (Better Auth sign-up, auto-seed 7 kategori Indonesia, presisi `Decimal` `1000000.00 + 250000.50 - 49999.75 = 1200000.75`, summary 6 bulan, guard `409 CONFLICT`, anti-IDOR `404`) + uji HTTP produksi (`GET /` → `200`, `GET /dashboard` tanpa login → `307 /login`, `GET /api/v1/wallets` tanpa login → `401 UNAUTHORIZED`). |
| Keamanan Dasar & Isolasi Data | **LOLOS** | `.env` tidak ter-commit (`git ls-files .env` kosong), password di-hash Better Auth, semua rute `/api/v1/*` dijaga `getRequiredSession`, semua service memfilter `userId`, nol raw SQL, nol `Float` di `schema.prisma`. |
| Kepatuhan `DESIGN.md` v2.0 | **LOLOS** | Design Tokens Light & Dark, Modal Akrilik (`.surface-acrylic` `-8%`), Topbar wide pill `Expenses`, Floating Sidebar (24 ikon kustom SVG), 4 aset `.webp` teroptimasi, Recharts `ComposedChart`, dan **0 import 3D** di rute `(dashboard)`. |
| Cakupan User Story PRD (`US-01`..`US-09`) | **LOLOS** | Seluruh 3 fitur inti MVP (Auth + Isolasi, Dompet & Kategori, Transaksi + Dashboard + Landing Page) tersedia dan berfungsi end-to-end. |

---

## Temuan

| ID | Tingkat | Pemilik | Deskripsi | Cara Mereproduksi | Saran |
|---|---|---|---|---|---|
| `QA-01` | **RENDAH** | Frontend | Terdapat 1 warna *hardcoded hex* (`fill: "#FFFFFF"`) pada titik aktif sparkline Hero Teal Card. | Cek `src/components/dashboard/kpi-cards.tsx` baris 76 (`activeDot={{ r: 4, fill: "#FFFFFF" }}`). | Ganti ke `var(--primary-foreground)` pada iterasi perbaikan minor agar 100% memakai Design Tokens. |
| `QA-02` | **RENDAH** | Koordinator | `npm audit` melaporkan kerentanan upstream pada dependensi yang membutuhkan *major breaking upgrade* (`vitest`/`tinypool` & `prisma/@prisma/config` dev-only; `next/postcss` build-time; `zod < 4.6.6` untuk input koleksi raksasa). | Jalankan `npm audit --omit=dev --audit-level=high`. | Risiko runtime MVP sangat rendah (tidak memproses CSS user-supplied, semua input Zod dibatasi panjangnya). Jadwalkan upgrade ke Next 16 / Zod 4 / Vitest 5 pada siklus maintenance pasca-MVP. |
| `QA-03` | **RENDAH** | QA & Reviewer | Pengujian E2E browser Playwright otomatis belum dimasukkan ke workflow GitHub Actions (saat ini verifikasi E2E memakai skrip live PostgreSQL + HTTP server). | Cek `.github/workflows/ci.yml`. | Tambahkan suite Playwright (`tests/e2e/`) pada fase pasca-MVP agar regresi visual/browser juga tercek otomatis di CI. |
| `QA-04` | **RENDAH** | Arsitek | `docs/openapi.yaml` masih mencantumkan path `/api/v1/auth/*`, sedangkan implementasi Better Auth menggunakan standar `/api/auth/*` (Cookie + Bearer). | Bandingkan `docs/openapi.yaml` dengan `src/app/api/auth/[...all]/route.ts`. | Sinkronkan path auth di `docs/openapi.yaml` sebelum tahap pengembangan Mobile APK. |

> **Catatan Verdict:** Tidak ditemukan temuan tingkat **TINGGI** maupun **SEDANG**. Sesuai standar `.agents/qa-reviewer.md`, proyek dinyatakan **LOLOS** untuk masuk ke **Gate 2 (Persetujuan Manusia untuk Merge ke `main`)**.

---

## Yang Sudah Baik
- **Akurasi Finansial:** Seluruh nominal di PostgreSQL menggunakan `@db.Decimal(15, 2)`, kalkulasi memakai `BigInt` sen (`src/lib/money.ts`), transmisi JSON memakai string desimal 2 digit, dan tampilan UI konsisten memakai `formatIDR` + `tabular-nums`.
- **Keamanan & Isolasi Multi-Tenant:** Better Auth + Prisma Adapter terpasang rapi lengkap dengan plugin `bearer()` siap Mobile APK; anti-IDOR teruji baik di unit test maupun langsung di PostgreSQL.
- **Kualitas UI & Performa:** 4 aset Nano Banana terkompres dari `~5 MB` menjadi total `65 KB` (`.webp`), 24 ikon kustom SVG bersih dengan `currentColor`, dan 0 library 3D bocor ke rute dashboard.
- **Disiplin Git:** Riwayat commit atomik dan deskriptif terjaga utuh di `main`, `feat/backend`, `feat/frontend`, `feat/integration`, dan `chore/qa`.
