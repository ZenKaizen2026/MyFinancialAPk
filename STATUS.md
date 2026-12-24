# STATUS.md — Papan Status Proyek MyFinancial

> **Catatan Arsitektur (Keputusan Manusia, 2026-12-08):**
> Proyek **MyFinancial** melakukan pivot tahap awal ke **Web-App** terlebih dahulu dengan arsitektur **Next.js (App Router) + React + TypeScript strict + Tailwind CSS + shadcn/ui + PostgreSQL + Prisma ORM (`Decimal`) + Zod + Auth.js/Better Auth**.
> Dokumen di `.agents/` tetap dipakai sebagai panduan alur kerja tim agent (tanpa diubah); keputusan tech stack terbaru yang berlaku tercantum di `docs/PRD.md` dan `docs/ARCHITECTURE.md`.

Fase saat ini: **Fase 3 — Implementasi Paralel (T04 Backend & T05 Frontend)**
Putaran perbaikan QA: 0 / 3
Gate 1: disetujui (2026-12-24) · Gate 2: belum

| ID | Tugas | Pemilik | Status | Catatan |
|---|---|---|---|---|
| T01 | Susun PRD (`docs/PRD.md`) | Koordinator | DONE | Selesai 2026-12-08, mencakup pivot Web-App Next.js & 3 fitur inti MVP |
| T02 | Rancang arsitektur (`docs/ARCHITECTURE.md`), kontrak API (`docs/openapi.yaml`), & sistem desain (`docs/DESIGN.md`) | Arsitek | DONE | Selesai 2026-12-24 (`DESIGN.md` v2.0 Tahap 0–4 + 4 aset Nano Banana + 24 ikon kustom) |
| T03 | Setup repo Git, Next.js, Docker Compose (PostgreSQL), Prisma, aset WebP/SVG, CI | Koordinator | DONE | Selesai 2026-12-24: `prisma validate/generate`, `typecheck`, `lint`, `vitest` (5/5), `next build` hijau. *(Catatan: nyalakan Docker Desktop untuk menjalankan `docker compose up -d` & migrasi awal)* |
| T04 | Implementasi backend (`prisma/`, `src/services/`, `src/actions/`, `src/app/api/`) | Backend | TODO | Menunggu T03 |
| T05 | Implementasi frontend (UI shadcn/ui, Tailwind, Motion, Recharts, landing 3D) | Frontend | TODO | Menunggu T03 (bisa paralel dengan T04 pakai mock dari `openapi.yaml`) |
| T06 | Integrasi end-to-end (sambungkan UI ke API & Server Actions asli) | Backend + Frontend | TODO | Menunggu T04 & T05 |
| T07 | Audit QA (`docs/QA_REPORT.md`) | QA & Reviewer | TODO | Menunggu T06 |
| T08 | Review + Pull Request | QA & Reviewer | TODO | Menunggu T07 verdict LOLOS |
| T09 | `README.md` + deploy produksi | Koordinator | TODO | Menunggu persetujuan Gate 2 |

## Log keputusan
- **2026-12-08 — Pivot ke Web-App & Stack Terbaru (Manusia):**
  - Fokus tahap pertama adalah Web-App **MyFinancial** menggunakan Next.js (App Router), React, TypeScript strict, Tailwind CSS, shadcn/ui, Lucide React, Motion, Recharts/Tremor, React Three Fiber/Spline (khusus landing page), PostgreSQL + Prisma (`Decimal`), Zod + React Hook Form, Auth.js / Better Auth.
  - Logika bisnis dipisahkan ke `src/services` / `src/actions` dan diekspos via REST API JSON di `src/app/api` agar siap dikonsumsi aplikasi mobile (APK) di fase lanjutan.
  - Folder `.agents/` tidak diubah.
  - Proyek Flutter lama (`my_financial/`) dan `System intruction.md` dipertahankan sebagai arsip referensi, bukan target kode aktif saat ini.
- **2026-12-24 — Persetujuan Gate 1 & Penguncian Library (Manusia):**
  - Gate 1 **disetujui** (PRD, ARCHITECTURE, OpenAPI, dan DESIGN v2.0 Tahap 0–4 beserta 4 aset visual + 24 ikon kustom terverifikasi).
  - **Autentikasi dikunci:** **Better Auth** (Prisma Adapter, mendukung Web Cookie & Bearer token siap Mobile APK).
  - **Grafik dikunci:** **Recharts** (mendukung `ComposedChart` untuk memadukan area chart gradient lembut + bar chart lembut sesuai Design Tokens dalam satu kartu dengan keterbacaan tinggi).
