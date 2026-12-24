# Roadmap Pasca-Deploy: MyFinancial

> **Live:** _(diisi setelah deploy pertama di Vercel)_
> **Stack:** Next.js (App Router) · React · TypeScript (`strict`) · Tailwind CSS · `shadcn/ui` · Lucide React · Motion · Recharts/Tremor · React Three Fiber / Spline *(khusus Landing Page)* · PostgreSQL + Prisma ORM (`Decimal`) · Zod + React Hook Form · Auth.js / Better Auth · Vitest/Playwright · Docker · GitHub Actions
> **Referensi:** `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/openapi.yaml`, roadmap.sh (Full Stack, Frontend, Backend, DevOps, Git/GitHub).

## 0. Prinsip: kenapa proyek tidak berhenti di "deploy"
Deploy terasa seperti garis finish. Padahal di dunia kerja, deploy itu **hari pertama**. Ubah mindset:
- **Produk = backlog yang hidup.** Setiap isu kecil = 1 issue = 1 PR = commit atomik hijau.
- **Streak bukan tujuan, tapi efek samping** dari kerja kecil harian (target: 30–60 menit/hari, progres minimal 1%/hari).
- Rekruter IT menilai: *riwayat commit atomik yang konsisten, PR/issue yang rapi, README, tes, CI hijau, dan bukti iterasi*, bukan sekadar titik hijau.

> [!TIP]
> Aturan anti-bolong: tiap hari cukup 1 dari ini: tulis 1 tes unit kalkulasi `Decimal`, perbaiki 1 detail UI responsif, update 1 dokumen, tutup 1 issue kecil, atau refactor 1 fungsi di `src/services/`.

---

## 1. Backlog Awal Pasca-MVP (dari standar kualitas & folder `referensi/`)
| # | Item Backlog | Prioritas | Label issue |
|---|---|---|---|
| 1 | Uji responsif dashboard & form transaksi di 375 / 768 / 1024 / 1280px | Tinggi | `qa`, `responsive` |
| 2 | Validasi inline per-field (Zod + React Hook Form) & format input Rupiah (`id-ID`) | Tinggi | `feat`, `ux`, `a11y` |
| 3 | Mode Demo / akun tamu di Landing Page agar rekruter bisa coba tanpa daftar | Sedang | `feat`, `ux` |
| 4 | Lupa / reset password dengan token kedaluwarsa & rate limit | Sedang | `feat`, `auth` |
| 5 | Transfer antar-dompet (atomik via `prisma.$transaction`) | Sedang | `feat`, `finance` |
| 6 | Fitur Anggaran bulanan (*Budgets*, lihat `referensi/budgets.jpg`) | Sedang | `feat`, `finance` |
| 7 | Halaman 404, loading skeleton, empty state, dan error boundary rapi | Rendah | `ux` |
| 8 | Export transaksi ke CSV / PDF & Import CSV | Rendah | `feat`, `data` |

---

## 2. Fase-fase Pasca-Deploy (berurutan, tiap fase ±1–3 minggu)

### Fase 1 — Rapikan fondasi repositori (Minggu 1)
- [ ] Buat GitHub Projects (board Kanban: Backlog → Doing → Review → Done).
- [ ] Input 8 item backlog awal sebagai Issues + label + milestone `v1.1`.
- [ ] Tulis `README.md` kuat: link demo, screenshot Light & Dark mode, fitur, diagram arsitektur, cara menjalankan (`docker compose up` + `prisma migrate`), dan `.env.example`.
- [ ] Tambah `CONTRIBUTING.md`, `LICENSE`, template Issue/PR.
- [ ] Aktifkan branch protection `main` + wajib CI hijau.
- [ ] Jalankan alur **branch → PR → Rebase/Merge commit** dengan Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`) agar riwayat commit atomik tetap terjaga.
- **Selesai jika:** repo terlihat profesional dalam 30 detik pertama.

### Fase 2 — Perbaikan, Akurasi Finansial & Kualitas (Minggu 2–3)
- [ ] Verifikasi seluruh kalkulasi `Decimal(15, 2)` di `src/services/` dan `src/lib/money.ts` dengan unit test Vitest (termasuk edge case angka besar & desimal).
- [ ] Uji isolasi `userId` (tes keamanan anti-IDOR di setiap endpoint `/api/v1/*`).
- [ ] Validasi inline per-field (React Hook Form + shared Zod schema), loading skeleton, empty state, dan halaman 404.
- [ ] Aksesibilitas & performa: kontras WCAG AA (Light & Dark mode), navigasi keyboard, skor Lighthouse ≥ 90 di dashboard dan ≥ 85 di landing page 3D.
- [ ] E2E Playwright untuk alur inti (register → login → buat dompet → catat transaksi → cek saldo & grafik).
- [ ] CI GitHub Actions: `lint` + `typecheck` + `test` di setiap PR + badge di `README.md`.
- **Selesai jika:** CI hijau, coverage layanan inti jelas, skor Lighthouse tercatat di `README.md`.

### Fase 3 — Fitur Produk Lanjutan (Minggu 4–7)
Kerjakan **satu fitur per milestone kecil**:
- [ ] Transfer antar-dompet (atomik di database).
- [ ] Anggaran (*Budgets*) per kategori bulanan + progress bar & indikator melebihi batas.
- [ ] Target tabungan (*Goals*) & catatan utang/piutang (*Debts*).
- [ ] Transaksi berulang (*Recurring* / *Templates*).
- [ ] Pencarian cepat, filter multi-kriteria, dan export CSV/PDF.
- [ ] Landing page dengan mode demo (akun tamu) + optimasi 3D *lazy-load*.
- [ ] Halaman `/settings` (preferensi tema Light/Dark/System, profil, ganti password).
- **Selesai jika:** tiap fitur punya issue, PR, tes, dan entri changelog.

### Fase 4 — Engineering "Level Industri" (Minggu 8–10)
- [ ] Keamanan API: rate limiting, header keamanan ketat, audit log perubahan transaksi sensitif, pagination standar di semua list endpoint.
- [ ] Database: audit indeks query (`EXPLAIN ANALYZE`), strategi seed & backup PostgreSQL.
- [ ] Publikasi dokumentasi `docs/openapi.yaml` (Swagger UI / Scalar) sebagai kontrak resmi konsumsi eksternal.
- [ ] Observability: Sentry (error tracking), logging terstruktur, endpoint `/api/v1/health`, uptime monitor.
- [ ] Performa: analisis bundle Next.js, caching RSC yang tepat (`revalidateTag` / `revalidatePath`).
- [ ] Preview deployment tiap PR (Vercel) + pemisahan environment staging vs production.
- [ ] Semver + `CHANGELOG.md` + GitHub Releases (`v1.1.0`, `v1.2.0` …).
- **Selesai jika:** ada monitoring error/uptime dan rilis bernomor.

### Fase 5 — Ekspansi Mobile APK & Fitur Lanjutan (Bulan 3+)
- [ ] **Integrasi Aplikasi Mobile (APK):** Sambungkan klien mobile (`my_financial/` atau build baru) langsung ke REST API JSON `src/app/api/v1/*` tanpa merombak backend.
- [ ] Multi-mata uang (*currency rates*) & pencatatan investasi (*Investments*).
- [ ] Kolaborasi / *Group sharing* anggaran keluarga/tim (role owner/editor/viewer).
- [ ] PWA / mode offline-first dengan sinkronisasi transaksi.
- [ ] Fitur AI opsional: ringkasan kebiasaan belanja bulanan & deteksi anomali pengeluaran.
- [ ] i18n (ID/EN) + tulis 2–3 catatan belajar untuk portofolio/wawancara.
- **Selesai jika:** Web-App & Mobile APK berbagi satu backend modular yang stabil.

---

## 3. Ritme Mingguan (Anti-Bolong)
| Hari | Fokus (30–60 mnt) |
|---|---|
| Senin | Pilih 2–3 issue untuk minggu ini |
| Selasa–Kamis | Kerjakan 1 issue/hari → PR kecil dengan commit atomik |
| Jumat | Tes, refactor, review PR sendiri |
| Sabtu | Dokumentasi / pelajari 1 topik fundamental (DB, Next.js, Auth) |
| Minggu | Update changelog + refleksi singkat (5 baris) |

---

## 4. Slot Referensi Desain (untuk dibaca agent)
> Referensi tangkapan layar aplikasi keuangan awal tersedia di folder `referensi/` (mis. `accounts.jpg`, `records.jpg`, `budgets.jpg`, `category.jpg`). Untuk referensi visual web modern baru, simpan di `docs/design-refs/` lalu rujuk di bawah. Agent **wajib** membaca bagian ini sebelum mengubah UI: tiru pola (layout, spasi, warna, motion), **jangan menyalin aset/merek**.

### 4.1 Baseline Desain MyFinancial Web-App
> **Sumber Kebenaran Visual:** Lihat [`docs/DESIGN.md`](./docs/DESIGN.md) untuk token warna lengkap (Light & Dark Mode), skala tipografi (`Outfit` + `tabular-nums`), radius, grid bento 12 kolom, dan aturan komponen.
- **Sistem Komponen:** Tailwind CSS + `shadcn/ui` + Lucide React (SVG satuan `Font-Awesome` hanya jika butuh ikon khusus).
- **Arah Estetika:** *Soft Mint-Teal Bento* (`#EEF5F4` + accent `#2C7F75`, radius kartu `24px–28px`, floating icon rail) dengan adaptasi **Dark Mode** resmi (*Deep Forest Slate* `#091110` + `#3FB2A4`).
- **Motion:** Motion (Framer Motion) untuk transisi angka saldo, perpindahan tab/menu, dan dialog; wajib hormati `prefers-reduced-motion` (durasi 150–300ms).
- **Grafik:** Recharts atau Tremor untuk arus kas & alokasi pengeluaran.
- **3D (Khusus Landing Page):** React Three Fiber / Spline hanya di `/`, wajib *lazy-load* + fallback statis. **Dilarang di `/dashboard`.**
- **Tone copy:** Tenang, jelas, profesional, Bahasa Indonesia, format angka Rupiah (`id-ID`).

### 4.2 Slot Referensi
- **REF-01 · Dashboard Bento & Visual Hierarchy (Aktif):** Diadaptasi dari pola layout, warna mint-teal, floating sidebar, KPI cards, dan chart `https://finora-dashboard-nine.vercel.app/revenue` — terdokumentasi penuh di [`docs/DESIGN.md`](./docs/DESIGN.md). *(Jangan menyalin logo/merek/konten Finora.)*
- **REF-02 · Landing Page + Hero 3D:** `docs/design-refs/ref-02.png` *(opsional, ikuti palet `docs/DESIGN.md`)*
- **REF-03 · Referensi Domain Keuangan (Mobile):** lihat folder `referensi/` (`accounts.jpg`, `records.jpg`, `category.jpg`, `budgets.jpg`).

### 4.3 Aturan Agent Saat Mengubah UI
1. Jika slot `docs/design-refs/` kosong, ikuti baseline **4.1** dan standar `shadcn/ui`.
2. Gunakan design tokens (CSS variables), jangan hardcode warna acak.
3. Motion wajib hormati `prefers-reduced-motion` dan tidak memblokir interaksi.
4. Uji viewport `375px`, `768px`, dan `1280px` pada Light & Dark mode, serta cek kontras WCAG AA.

---

## 5. Peta Belajar (Fokus Junior Fullstack)
| Topik | Kenapa penting untuk MyFinancial |
|---|---|
| Next.js App Router (RSC vs Client) | Fondasi performa & keamanan data server |
| PostgreSQL + Prisma (`Decimal`, relasi, indeks) | Akurasi uang & kecepatan query transaksi |
| Auth.js / Better Auth + Session Security | Isolasi data keuangan per `userId` |
| Zod + React Hook Form | Validasi ganda yang aman & UX form yang rapi |
| Testing (Vitest & Playwright) | Mencegah bug kalkulasi finansial saat refactor |
| Git, PR, & GitHub Actions CI | Kebiasaan kerja profesional tim engineering |
| REST API Design (OpenAPI) | Jembatan Web-App ke Mobile APK |

## 6. Definition of "Terus Hidup"
- [ ] ≥ 1 rilis bernomor per bulan
- [ ] Issue terbuka & tertutup seimbang
- [ ] CI hijau, `README.md` mutakhir, demo selalu bisa dicoba
- [ ] Satu catatan belajar singkat per rilis
- [ ] Setiap 3 bulan: tinjau ulang roadmap ini
