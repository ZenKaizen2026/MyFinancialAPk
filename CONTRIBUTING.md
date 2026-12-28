# Panduan Kontribusi — MyFinancial (`MyFinancialAPk`)

Terima kasih sudah berkontribusi di **MyFinancial**. Dokumen ini menjelaskan alur kerja repositori, standar commit, aturan keamanan, dan daftar periksa verifikasi sebelum membuat Pull Request (PR).

---

## 1. Alur Branch & Pull Request

- **Dilarang commit langsung ke `main`.** Semua perubahan dikerjakan di branch terpisah yang dibuat dari `origin/main`:
  - `feat/<nama-fitur>` — fitur baru
  - `fix/<nama-perbaikan>` — perbaikan bug atau celah keamanan
  - `chore/<nama-tugas>` — pemeliharaan repo, CI, dependensi, atau template
  - `docs/<nama-dokumen>` — pembaruan dokumentasi
- **Catatan pemicu CI:** Workflow GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) otomatis berjalan pada `push` ke `main`, `feat/*`, `chore/*`, serta pada setiap `pull_request` menuju `main`.
- **Strategi Merge:** Gunakan **Rebase and merge** atau **Create a merge commit** (hindari *Squash and merge* agar riwayat commit atomik tetap terjaga rapi).

---

## 2. Standar Commit (Conventional Commits & Atomic Commits)

Setiap commit wajib **atomik** (1 commit = 1 unit perubahan logis yang utuh dan tidak mematahkan build/typecheck) menggunakan format [Conventional Commits](https://www.conventionalcommits.org/):

```text
<type>(<scope>): <ringkasan singkat dalam huruf kecil>
```

Tipe yang umum digunakan:
- `feat:` — fitur atau kemampuan baru
- `fix:` — perbaikan bug atau kerentanan
- `docs:` — dokumentasi (`README.md`, `CHANGELOG.md`, dll.)
- `test:` — penambahan atau perbaikan unit/integrasi test
- `refactor:` — perapihan kode tanpa mengubah perilaku eksternal
- `chore:` — konfigurasi, CI, template, atau pembaruan non-fitur

---

## 3. Aturan Keamanan & Arsitektur Proyek

1. **Jangan pernah commit rahasia atau berkas lokal privat:**
   - File `.env`, `.env.*.local`, dan folder `.security/` bersifat lokal privat dan tidak boleh masuk ke repositori publik.
2. **Isolasi Data Server-Side (`userId`):**
   - Setiap query Prisma pada data privat (`wallets`, `categories`, `transactions`, `dashboard`) wajib memfilter `userId` dari sesi server (`getRequiredSession()`), serta memvalidasi kepemilikan relasi agar terhindar dari IDOR.
3. **Akurasi Finansial:**
   - Nominal uang di database memakai `@db.Decimal(15, 2)` dan perhitungan di aplikasi menggunakan aritmatika `BigInt` sen (`src/lib/money.ts`), **bukan** `Float`.
4. **Isolasi 3D Landing Page:**
   - Komponen Three.js / React Three Fiber hanya diizinkan pada halaman publik `/` secara *lazy-loaded* (`ssr: false`) dan tidak boleh di-import di `/dashboard` maupun rute privat lainnya.

---

## 4. Verifikasi Wajib Sebelum PR

Pastikan seluruh perintah berikut berjalan sukses di lokal sebelum membuka Pull Request:

```bash
npm run typecheck   # TypeScript strict (tsc --noEmit)
npm run lint        # ESLint (next lint)
npm run test        # Unit tests (Vitest)
npm run build       # Build produksi Next.js (wajib jika menyentuh kode/konfigurasi)
```

Jika mengubah skema Prisma (`prisma/schema.prisma`), jalankan juga:

```bash
npx prisma generate
npx prisma migrate dev
```

Lihat [README.md](README.md) untuk panduan setup lokal lengkap dan [CHANGELOG.md](CHANGELOG.md) untuk catatan rilis.
