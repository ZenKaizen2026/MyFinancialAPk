# PRD — MyFinancial (Web-App MVP)

> **Versi:** 1.0 (Pivot Web-App)
> **Tanggal:** 2026-12-08
> **Status:** Siap Review Gate 1
> **Pemilik Dokumen:** Koordinator

---

## 1. Latar Belakang & Tujuan Produk
**MyFinancial** adalah aplikasi pencatatan dan pemantauan keuangan pribadi berbasis web (dengan arsitektur API modular yang siap dikonsumsi aplikasi mobile/APK di tahap berikutnya).

Tujuan MVP ini adalah membantu pengguna mencatat pemasukan, pengeluaran, dan saldo di berbagai dompet/rekening secara akurat, cepat, dan aman, lalu menampilkan ringkasan arus kas dalam dashboard yang bersih, modern, dan mendukung *dark mode*.

### Keputusan Pivot Stack (Disetujui Manusia, 2026-12-08)
Proyek awalnya direncanakan sebagai aplikasi Flutter (`my_financial/`). Saat ini dilakukan pivot ke **Web-App terlebih dahulu** dengan standar arsitektur berikut:
- **Core:** Next.js (App Router), React, TypeScript (`strict` mode), mengutamakan React Server Components (RSC) dan Client Components secara selektif.
- **UI & Visualisasi:** Tailwind CSS, `shadcn/ui`, Lucide React, Motion (micro-interactions), Recharts atau Tremor (grafik keuangan), serta React Three Fiber / Spline **khusus di landing page** (dilarang di dashboard utama).
- **Database & Validasi:** PostgreSQL + Prisma ORM (wajib tipe `Decimal` untuk nominal uang, dilarang `Float`), validasi klien & server dengan Zod + React Hook Form.
- **Autentikasi:** Auth.js (NextAuth.js) atau Better Auth dengan Prisma Adapter, isolasi data ketat per `userId` di server.
- **Modularitas Siap APK:** Pemisahan logika bisnis di `src/services` / `src/actions` dan penyediaan REST API JSON di `src/app/api`.

> **Catatan:** Aturan proses kerja tetap mengacu pada `.agents/AGENTS.md` (tanpa mengubah folder `.agents/`), sedangkan spesifikasi tech stack yang berlaku adalah spesifikasi di dokumen ini dan `docs/ARCHITECTURE.md`.

---

## 2. Target Pengguna
- **Pengguna Pribadi (Individu):** Pelajar, pekerja, atau freelancer yang ingin memantau saldo lintas rekening/dompet (tunai, bank, e-wallet) dan melihat arus kas bulanan tanpa spreadsheet rumit.
- **Format Default:** Mata uang Rupiah (`IDR`, format `id-ID`), antarmuka Bahasa Indonesia, mendukung tema terang (*light mode*) dan gelap (*dark mode*).

---

## 3. Ruang Lingkup Fitur Inti (MVP — 3 Fitur Utama)

Sesuai prinsip ruang lingkup kecil dan terukur, MVP hanya mencakup **3 fitur inti**:

### Fitur 1 — Autentikasi & Isolasi Akun
Pengguna memiliki akun pribadi yang aman sehingga seluruh data keuangan terisolasi per `userId`.
- **US-01 (Daftar Akun):** Sebagai pengguna baru, saya ingin mendaftar dengan nama, email, dan password agar saya punya ruang pencatatan keuangan pribadi.
- **US-02 (Masuk & Keluar):** Sebagai pengguna terdaftar, saya ingin login dan logout dengan aman agar hanya saya yang bisa mengakses data saya.
- **US-03 (Perlindungan Rute):** Sebagai sistem, saya harus mengarahkan pengguna yang belum login ke halaman `/login` saat mencoba membuka `/dashboard`, serta mengembalikan `401 Unauthorized` pada endpoint API privat.

### Fitur 2 — Manajemen Dompet (Rekening) & Kategori
Pengguna dapat mengelompokkan sumber dana dan pos transaksi.
- **US-04 (Kelola Dompet/Rekening):** Sebagai pengguna, saya ingin membuat, melihat, mengubah, dan menghapus dompet/rekening (misal: Tunai, BCA, GoPay) lengkap dengan saldo awal agar total kekayaan tercatat rapi.
- **US-05 (Kelola Kategori):** Sebagai pengguna, saya ingin menggunakan kategori bawaan (misal: Gaji, Makanan, Transportasi, Tagihan) serta menambah/mengedit kategori kustom untuk tipe `INCOME` atau `EXPENSE`.

### Fitur 3 — Pencatatan Transaksi & Dashboard Ringkasan Arus Kas
Pengguna mencatat arus uang harian dan langsung melihat dampaknya pada saldo dan grafik.
- **US-06 (Catat Transaksi):** Sebagai pengguna, saya ingin menambah, melihat, mengedit, dan menghapus transaksi (`INCOME` / `EXPENSE`) yang terhubung ke dompet dan kategori tertentu, dengan kalkulasi nominal yang presisi (`Decimal`).
- **US-07 (Filter & Pencarian Transaksi):** Sebagai pengguna, saya ingin memfilter daftar transaksi berdasarkan rentang tanggal, dompet, kategori, atau tipe transaksi agar mudah mengecek riwayat.
- **US-08 (Dashboard Ringkasan & Grafik):** Sebagai pengguna, saya ingin melihat kartu ringkasan (Total Saldo, Pemasukan Bulan Ini, Pengeluaran Bulan Ini, Arus Kas Bersih) serta grafik perbandingan pemasukan vs pengeluaran dan distribusi pengeluaran per kategori (Recharts/Tremor) di dashboard yang ringan (tanpa elemen 3D).
- **US-09 (Landing Page Modern):** Sebagai pengunjung, saya ingin melihat halaman pembuka (`/`) dengan visual modern (termasuk elemen 3D interaktif yang *lazy-loaded*) dan tombol ajakan masuk/daftar.

---

## 4. Daftar "Tidak Dikerjakan Sekarang" (Out of Scope MVP)
Fitur-fitur berikut (sebagian terinspirasi dari folder `referensi/`) sengaja ditunda ke fase pasca-MVP agar rilis pertama tetap fokus dan solid:
- Transfer antar-dompet & konversi multi-mata uang (*currency rates*).
- Anggaran (*Budgets*) dengan batas peringatan bulanan.
- Target tabungan (*Goals*), pencatatan utang/piutang (*Debts*), dan portofolio investasi (*Investments*).
- Transaksi berulang (*Recurring/Templates*), *Shopping list*, *Warranties*, dan *Loyalty cards*.
- Kolaborasi / *Group sharing* antar pengguna.
- Import/Export CSV, Excel, atau PDF.
- Aplikasi mobile native/APK (baru dikerjakan setelah REST API Web-App stabil).
- Fitur AI rekomendasi keuangan.

---

## 5. Persyaratan Non-Fungsional
1. **Keamanan:** Password di-hash (bcrypt/argon2), validasi Zod di klien & server, semua query Prisma wajib memfilter `userId` dari sesi server, tidak ada rahasia (*secret*) di repositori.
2. **Akurasi Finansial:** Semua nominal uang wajib memakai `Decimal(15, 2)` di PostgreSQL/Prisma, tidak pernah menggunakan `Float` atau aritmatika floating-point mentah.
3. **Performa & Aksesibilitas:** Dashboard bebas elemen 3D; elemen 3D di landing page wajib *lazy-load* dengan fallback statis; mendukung *dark mode* konsisten; responsif di mobile (375px), tablet (768px), dan desktop (1280px); menghormati `prefers-reduced-motion`.
4. **Kualitas Kode:** TypeScript `strict` tanpa `any` tanpa alasan, format error API seragam `{ "error": { "code": "...", "message": "..." } }`, setiap fitur punya minimal 1 tes otomatis.

---

## 6. Kriteria Sukses MVP (Definition of Done)
- [ ] Alur utama berjalan *end-to-end*: Landing (`/`) → Register/Login → Buat Dompet → Catat Transaksi → Saldo & Grafik Dashboard ter-update akurat → Logout.
- [ ] Semua endpoint di `docs/openapi.yaml` terimplementasi dan lolos pengujian integrasi/unit.
- [ ] Isolasi data terverifikasi: User A tidak bisa membaca, mengubah, atau menghapus dompet/transaksi milik User B.
- [ ] `lint`, `typecheck`, unit test (Vitest), dan minimal 1 alur e2e (Playwright) berjalan hijau di CI.
- [ ] `docs/QA_REPORT.md` berstatus **LOLOS** dan disetujui manusia pada Gate 2.
