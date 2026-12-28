# MyFinancial — Personal Finance Web-App (MVP v1.0)

**Live Demo:** [myfinancial-web-hazel.vercel.app](https://myfinancial-web-hazel.vercel.app) · **Health Check:** [`/api/health`](https://myfinancial-web-hazel.vercel.app/api/health)

**MyFinancial** adalah aplikasi web pencatatan dan pemantauan keuangan pribadi modern berbasis **Next.js (App Router)** dengan arsitektur backend modular (*Services + Server Actions + REST API v1*) yang siap dikonsumsi oleh aplikasi mobile (**APK**) di fase berikutnya.

---

## Fitur Inti (MVP)

1. **Autentikasi & Isolasi Akun (`Better Auth` + `Prisma Adapter`)**
   - Pendaftaran (`/register`), masuk (`/login`), keluar (*logout*), dan proteksi rute privat via `src/middleware.ts`.
   - Auto-seed **7 kategori bawaan Indonesia** (*Gaji, Bonus & Lainnya, Makanan & Minuman, Transportasi, Tagihan & Utilitas, Belanja, Kesehatan*) saat user baru mendaftar.
   - Isolasi data ketat per `userId` di server (*anti-IDOR*) + dukungan Cookie Web dan Bearer Token siap Mobile APK.
2. **Manajemen Dompet & Kategori**
   - CRUD Dompet (`CASH`, `BANK`, `EWALLET`, `OTHER`) dan Kategori (`INCOME`, `EXPENSE`) dengan 24 ikon kustom SVG (`currentColor`).
   - Proteksi integritas data (`409 CONFLICT`) agar dompet/kategori yang masih bertransaksi tidak terhapus secara tidak sengaja.
3. **Pencatatan Transaksi, Dashboard Bento & Visualisasi Arus Kas**
   - Akurasi finansial penuh menggunakan `@db.Decimal(15, 2)` di PostgreSQL/Prisma, kalkulasi `BigInt` sen (`src/lib/money.ts`), format Rupiah `id-ID`, dan `tabular-nums`.
   - Dashboard Bento (`/dashboard`), Arus Kas (`/cashflow`), Pengeluaran (`/expenses`), dan Daftar Transaksi (`/transactions`) dengan **Recharts `ComposedChart`** (kombinasi area gradient lembut + bar lembut), **Modal Akrilik** (`.surface-acrylic`), serta dukungan **Light & Dark Mode**.
   - **Landing Page (`/`)** dengan stage visual interaktif *lazy-loaded* dan fallback `.webp` statis (isolasi penuh: **0 import 3D di `/dashboard`**).

---

## Tech Stack

| Lapisan | Teknologi |
|---|---|
| Framework & Bahasa | Next.js 15 (App Router), React 19, TypeScript (`strict`) |
| UI & Styling | Tailwind CSS v4, `shadcn/ui`, `next-themes`, `sonner`, Motion, 24 Custom SVG Icons |
| Grafik | Recharts (`ComposedChart`, `PieChart`, `BarChart`, `LineChart`) |
| Database & ORM | PostgreSQL 16 (Docker Compose), Prisma ORM (`@db.Decimal(15, 2)`) |
| Validasi & Form | Zod (shared client/server) + React Hook Form |
| Autentikasi | Better Auth + Prisma Adapter (`bearer` + `nextCookies`) |
| Testing & CI | Vitest (35 unit tests), GitHub Actions CI |

---

## Cara Menjalankan di Lokal (Dari Nol)

### Prasyarat
- **Node.js** `>= 20` (atau `22` / `26`) & `npm`
- **Docker Desktop** (untuk menjalankan PostgreSQL lokal)

### Langkah Setup
1. **Clone & masuk ke folder proyek:**
   ```bash
   git clone https://github.com/ZenKaizen2026/MyFinancialAPk.git
   cd MyFinancialAPk
   ```

2. **Install dependensi:**
   ```bash
   npm install
   ```

3. **Siapkan environment variables:**
   Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
   *(Di Windows PowerShell: `Copy-Item .env.example .env`)*
   Pastikan `DATABASE_URL` mengarah ke port `5433` (default Docker Compose agar tidak bentrok dengan PostgreSQL port `5432` lokal) dan `BETTER_AUTH_SECRET` berisi string acak minimal 32 karakter.

4. **Jalankan PostgreSQL via Docker Compose:**
   ```bash
   docker compose up -d --wait
   ```

5. **Jalankan migrasi Prisma & generate client:**
   ```bash
   npx prisma migrate dev
   npx prisma generate
   ```

6. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Perintah Verifikasi & Pengujian

```bash
npm run typecheck   # Cek TypeScript strict (tsc --noEmit)
npm run lint        # Cek ESLint (next lint)
npm run test        # Jalankan seluruh 35 unit test (Vitest)
npm run build       # Build produksi Next.js
npm run db:studio   # Buka Prisma Studio untuk inspeksi tabel PostgreSQL
```

---

## Ringkasan REST API v1 (Siap Web & Mobile APK)

Seluruh endpoint privat memerlukan Cookie sesi Better Auth atau header `Authorization: Bearer <token>`, dan mengembalikan format error seragam `{ "error": { "code": "...", "message": "..." } }`:

- **Health Check (Publik):** `GET /api/health` (verifikasi koneksi database PostgreSQL)
- **Auth (Better Auth):** `/api/auth/*` (`sign-up/email`, `sign-in/email`, `sign-out`, `get-session`)
- **Dompet:** `GET/POST /api/v1/wallets`, `GET/PATCH/DELETE /api/v1/wallets/[id]`
- **Kategori:** `GET/POST /api/v1/categories`, `PATCH/DELETE /api/v1/categories/[id]`
- **Transaksi:** `GET/POST /api/v1/transactions`, `GET/PATCH/DELETE /api/v1/transactions/[id]`
- **Dashboard:** `GET /api/v1/dashboard/summary?month=YYYY-MM`

---

## Panduan Deploy Produksi (Vercel + Neon PostgreSQL)

1. **Siapkan Database Produksi:** Buat database PostgreSQL gratis di **Neon** (atau via **Vercel Storage → Neon**, region Singapore `sin1`), sehingga `DATABASE_URL` (`?sslmode=require`) tersuntik otomatis.
2. **Import Repo ke Vercel:** Hubungkan repositori `ZenKaizen2026/MyFinancialAPk` di dashboard Vercel dan atur **Build Command** menjadi `npm run vercel-build` (`prisma generate && prisma migrate deploy && next build`).
3. **Atur Environment Variables di Vercel:**
   - `DATABASE_URL` = connection string PostgreSQL produksi (dengan `?sslmode=require`)
   - `BETTER_AUTH_SECRET` = string acak aman `>= 32` karakter (tipe Secret)
   - `BETTER_AUTH_URL` = URL produksi (mis. `https://myfinancial-web-hazel.vercel.app`)
   - `NEXT_PUBLIC_APP_URL` = URL produksi yang sama
4. **Verifikasi & Auto-Deploy:** Push/merge ke `main` memicu GitHub Actions CI (`lint`, `typecheck`, `test`, `build`) dan auto-deploy di Vercel. Cek `GET /api/health` untuk memastikan status `database: "connected"`.

---

## Dokumentasi Proyek

- [Product Requirements Document (`docs/PRD.md`)](docs/PRD.md)
- [Panduan Kontribusi (`CONTRIBUTING.md`)](CONTRIBUTING.md)
- [Catatan Rilis (`CHANGELOG.md`)](CHANGELOG.md)
- [Lisensi & Hak Cipta (`LICENSE`)](LICENSE)

---

## Lisensi

Copyright © 2026 **ZenKaizen2026** — **All Rights Reserved** (Hak Cipta Penuh).

Repositori ini ditampilkan untuk keperluan pembelajaran, peninjauan teknis, dan portofolio. Dilarang menyalin, memodifikasi, mendistribusikan, atau menggunakan kode sumber untuk tujuan komersial maupun non-komersial tanpa izin tertulis dari pemilik hak cipta. Lihat [LICENSE](LICENSE) untuk detail lengkap.
