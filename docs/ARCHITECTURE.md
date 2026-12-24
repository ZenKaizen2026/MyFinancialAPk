# ARCHITECTURE.md — Desain Sistem MyFinancial

> **Versi:** 1.0 (Pivot Web-App Next.js)
> **Tanggal:** 2026-12-08
> **Pemilik Dokumen:** Arsitek
> **Referensi:** `docs/PRD.md`, `docs/openapi.yaml`

---

## 1. Gambaran Umum Sistem

MyFinancial menggunakan arsitektur **Fullstack Modular Monolith** berbasis **Next.js (App Router)** dengan pemisahan ketat antara lapisan tampilan (*UI*), lapisan aksi/API (*Transport*), lapisan logika bisnis (*Services*), dan lapisan data (*Prisma + PostgreSQL*).

Pemisahan ini membuat:
1. Halaman Web dapat langsung membaca data secara aman dan cepat via **React Server Components (RSC)** & **Server Actions**.
2. Aplikasi Mobile (APK) di masa depan dapat langsung mengonsumsi **REST API JSON** di `src/app/api/*` yang memanggil lapisan `src/services/*` yang sama, tanpa duplikasi logika bisnis.

```mermaid
flowchart LR
  subgraph Client["Klien (Browser / Future Mobile APK)"]
    WebUI["Next.js Web UI\n(RSC + Client Components\nTailwind + shadcn/ui + Motion + Recharts)"]
    Landing3D["Landing Page Only\n(React Three Fiber / Spline\nLazy-Loaded)"]
    FutureAPK["Future Mobile APK\n(REST JSON Consumer)"]
  end

  subgraph NextServer["Next.js Server (App Router · TypeScript Strict)"]
    AuthLayer["Auth Layer\n(Auth.js / Better Auth\n+ Session Middleware)"]
    Actions["Server Actions\n(src/actions/*)"]
    ApiRoutes["REST API Route Handlers\n(src/app/api/v1/*)"]
    Validation["Zod Validation\n(src/lib/validations/*)"]
    Services["Business Logic Services\n(src/services/*)"]
  end

  subgraph Database["Penyimpanan Data"]
    Prisma["Prisma ORM\n(Decimal Precision)"]
    PG[("PostgreSQL")]
  end

  WebUI -->|"RSC Read / Server Action"| AuthLayer
  WebUI -->|"Client Fetch (opsional)"| ApiRoutes
  Landing3D -->|"Statis / Publik"| WebUI
  FutureAPK -->|"HTTPS JSON + Bearer/Cookie"| ApiRoutes

  AuthLayer --> Actions
  AuthLayer --> ApiRoutes
  Actions --> Validation --> Services
  ApiRoutes --> Validation --> Services
  Services --> Prisma --> PG
```

---

## 2. Tech Stack Resmi

| Lapisan | Teknologi | Catatan Wajib |
|---|---|---|
| Framework & Bahasa | Next.js (App Router), React, TypeScript (`strict: true`) | Utamakan RSC; Client Components hanya untuk form, filter, chart, modal, animasi. |
| Styling & Komponen | Tailwind CSS, `shadcn/ui`, Lucide React | Konsisten Light & Dark mode via CSS variables / design tokens. |
| Animasi & Grafik | Motion (Framer Motion), **Recharts** (dikunci Gate 1) | Hormati `prefers-reduced-motion`; mendukung `ComposedChart` (kombinasi area gradient lembut + bar lembut dalam 1 kartu). |
| Visual 3D | React Three Fiber (Three.js) atau Spline | **Hanya di Landing Page (`/`)**, wajib *lazy-load* + fallback statis. **Dilarang di `/dashboard`.** |
| Database & ORM | PostgreSQL + Prisma ORM | Nominal uang wajib `@db.Decimal(15, 2)` (`Decimal`), **dilarang `Float`**. |
| Validasi | Zod + React Hook Form | Skema Zod dipakai bersama (*shared*) di klien dan server. |
| Autentikasi | **Better Auth** + Prisma Adapter (dikunci Gate 1) | Verifikasi `session.user.id` di setiap query/mutasi server; siap Web Cookie & Bearer token Mobile APK. |
| Testing & CI | Vitest (unit/integrasi), Playwright (e2e), GitHub Actions | Lint + typecheck + test wajib hijau sebelum merge. |

---

## 3. Entity Relationship Diagram (ERD)

Seluruh entitas keuangan terikat pada `User` melalui `userId` dengan `ON DELETE CASCADE` untuk isolasi data penuh.

```mermaid
erDiagram
  User ||--o{ Session : has
  User ||--o{ Wallet : owns
  User ||--o{ Category : owns
  User ||--o{ Transaction : records
  Wallet ||--o{ Transaction : contains
  Category ||--o{ Transaction : classifies

  User {
    string id PK "cuid()"
    string name
    string email UK "unique, indexed"
    string passwordHash "argon2/bcrypt"
    datetime createdAt
    datetime updatedAt
  }

  Session {
    string id PK
    string userId FK "indexed"
    string token UK
    datetime expiresAt
    datetime createdAt
  }

  Wallet {
    string id PK "cuid()"
    string userId FK "indexed"
    string name "mis. Tunai, BCA, GoPay"
    string type "CASH | BANK | EWALLET | OTHER"
    decimal initialBalance "Decimal(15,2)"
    string currency "default IDR"
    string color "opsional, hex"
    string icon "opsional, lucide name"
    datetime createdAt
    datetime updatedAt
  }

  Category {
    string id PK "cuid()"
    string userId FK "indexed"
    string name "mis. Gaji, Makanan"
    string type "INCOME | EXPENSE"
    string icon "opsional"
    string color "opsional"
    boolean isDefault "default false"
    datetime createdAt
    datetime updatedAt
  }

  Transaction {
    string id PK "cuid()"
    string userId FK "indexed"
    string walletId FK "indexed"
    string categoryId FK "indexed"
    string type "INCOME | EXPENSE"
    decimal amount "Decimal(15,2), > 0"
    datetime date "indexed"
    string note "opsional"
    datetime createdAt
    datetime updatedAt
  }
```

### Indeks Penting di PostgreSQL (`schema.prisma`)
- `User`: `@@unique([email])`
- `Wallet`: `@@index([userId])`
- `Category`: `@@index([userId, type])`, `@@unique([userId, name, type])`
- `Transaction`:
  - `@@index([userId, date(sort: Desc)])` — mempercepat daftar transaksi terbaru & filter rentang tanggal.
  - `@@index([userId, walletId])` — mempercepat kalkulasi saldo per dompet.
  - `@@index([userId, categoryId])` — mempercepat agregasi grafik per kategori.

### Cara Menghitung Saldo Dompet (Akurasi Finansial)
Untuk mencegah ketidaksinkronan (*drift*) saldo:
- `currentBalance` sebuah dompet dihitung di server dari `initialBalance + SUM(INCOME) - SUM(EXPENSE)` menggunakan agregasi SQL/Prisma `Decimal` (bukan JS `number` / `Float`).
- Nominal dikirim via JSON sebagai **string desimal** (contoh: `"150000.00"`) agar presisi penuh tetap terjaga saat melewati JSON serialization ke Web maupun APK.

---

## 4. Struktur Folder Proyek

Struktur ini menempatkan aplikasi Web-App Next.js di root (atau folder `web/` jika ingin berdampingan rapi dengan arsip `my_financial/`). Rekomendasi utama di Fase 2 adalah **Next.js di root** atau **`apps/web`** — akan dikonfirmasi di Gate 1. Di bawah ini adalah struktur internal aplikasi Next.js:

```text
/
├── STATUS.md                       # Papan status proyek aktif
├── ROADMAP_POST_DEPLOY.md          # Peta jalan pengembangan pasca-deploy
├── docker-compose.yml              # PostgreSQL lokal (+ pgAdmin opsional)
├── .env.example                    # Template environment variables
├── prisma/
│   ├── schema.prisma               # Definisi model & relasi database
│   ├── seed.ts                     # Kategori bawaan & data demo
│   └── migrations/                 # Riwayat migrasi Prisma
├── docs/
│   ├── PRD.md                      # Kebutuhan produk
│   ├── ARCHITECTURE.md             # Dokumen ini
│   ├── openapi.yaml                # Kontrak REST API (sumber kebenaran)
│   ├── QA_REPORT.md                # Laporan audit QA (Fase 5)
│   └── design-refs/                # Screenshot referensi desain UI
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── page.tsx            # Landing page (3D lazy-loaded)
│   │   │   ├── login/page.tsx      # Halaman masuk
│   │   │   └── register/page.tsx   # Halaman daftar
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx          # Guard sesi + Sidebar/Navbar + ThemeToggle
│   │   │   ├── dashboard/page.tsx  # Ringkasan saldo & grafik (RSC, tanpa 3D)
│   │   │   ├── transactions/page.tsx
│   │   │   ├── wallets/page.tsx
│   │   │   └── categories/page.tsx
│   │   └── api/
│   │       └── v1/                 # REST API JSON (siap Web & Mobile APK)
│   │           ├── auth/
│   │           ├── wallets/
│   │           ├── categories/
│   │           ├── transactions/
│   │           └── dashboard/summary/route.ts
│   ├── actions/                    # Next.js Server Actions (thin wrapper → services)
│   │   ├── wallet.actions.ts
│   │   ├── category.actions.ts
│   │   └── transaction.actions.ts
│   ├── services/                   # Logika bisnis murni & query Prisma (wajib userId)
│   │   ├── wallet.service.ts
│   │   ├── category.service.ts
│   │   ├── transaction.service.ts
│   │   └── dashboard.service.ts
│   ├── lib/
│   │   ├── prisma.ts               # Singleton PrismaClient
│   │   ├── auth.ts                 # Konfigurasi Auth.js / Better Auth
│   │   ├── api-response.ts         # Helper response & error seragam
│   │   ├── money.ts                # Helper format IDR & operasi Decimal aman
│   │   └── validations/            # Skema Zod bersama (klien & server)
│   └── components/
│       ├── ui/                     # Komponen shadcn/ui
│       ├── landing/                # Hero & komponen 3D (R3F/Spline)
│       ├── dashboard/              # Kartu saldo, chart Recharts/Tremor
│       └── forms/                  # Form transaksi, dompet, kategori (RHF + Zod)
├── tests/
│   ├── unit/                       # Vitest (services, validations, money helper)
│   └── e2e/                        # Playwright (alur utama end-to-end)
└── my_financial/                   # [ARSIP] Proyek Flutter lama (tidak diubah di MVP Web)
```

---

## 5. Keputusan Teknis (ADR Singkat)

### ADR-01: Next.js App Router + Modular `services/` & `app/api/v1/`
- **Keputusan:** Menggunakan Next.js App Router sebagai fullstack framework dengan memisahkan logika bisnis di `src/services/` dan menyediakan REST API JSON di `src/app/api/v1/`.
- **Alasan:** Mempercepat rilis Web-App dengan RSC & Server Actions sambil tetap menyediakan kontrak REST API yang bersih agar aplikasi mobile (APK) nantinya bisa langsung terhubung tanpa membangun backend ulang.
- **Alternatif yang ditolak:** Memisah repo `frontend` (Vite) dan `backend` (Fastify) sejak awal (menambah overhead konfigurasi & deployment untuk tim kecil pada tahap pivot Web-App).

### ADR-02: Tipe Data `Decimal(15, 2)` & Serialisasi String untuk Uang
- **Keputusan:** Semua nominal uang disimpan sebagai `Decimal(15, 2)` di PostgreSQL/Prisma dan ditransmisikan sebagai string desimal (mis. `"250000.00"`) di JSON API.
- **Alasan:** Mencegah kesalahan pembulatan IEEE-754 floating-point (mis. `0.1 + 0.2 !== 0.3`) yang fatal pada aplikasi keuangan.
- **Alternatif yang ditolak:** `Float` / `Double` (tidak presisi) atau `Int` dalam sen (kurang intuitif saat debugging dan rawan salah skala jika nanti mendukung multi-mata uang).

### ADR-03: Autentikasi dengan Better Auth + Prisma Adapter (Dikunci Gate 1)
- **Keputusan:** Menggunakan **Better Auth** dengan Prisma Adapter (disetujui manusia pada Gate 1, 2026-12-24) karena native TypeScript, dukungan email+password out-of-the-box, dan siap sesi cookie + bearer token untuk ekspansi Mobile APK.
- **Alasan:** Mengurangi risiko bug keamanan sesi, hashing password, dan CSRF dibandingkan menulis autentikasi manual dari nol.
- **Alternatif yang ditolak:** Implementasi JWT manual dari nol (rentan celah rotasi token & pengelolaan sesi).

### ADR-04: Validasi Ganda dengan Shared Zod Schemas
- **Keputusan:** Satu definisi skema Zod di `src/lib/validations/*` digunakan oleh React Hook Form di klien dan oleh Server Actions / Route Handlers di server.
- **Alasan:** Menjamin pesan error konsisten dan validasi tidak bisa dilewati dengan memanggil API secara langsung.
- **Alternatif yang ditolak:** Validasi terpisah di klien dan server (rawan tidak sinkron).

### ADR-05: Format Error API Seragam
- **Keputusan:** Semua error dari `src/app/api/v1/*` wajib mengembalikan format:
  ```json
  {
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Nominal transaksi harus lebih besar dari 0"
    }
  }
  ```
- **Alasan:** Memenuhi standar `.agents/AGENTS.md` dan memudahkan penanganan error yang konsisten di Web maupun Mobile APK.
- **Alternatif yang ditolak:** Mengembalikan string error acak atau stack trace mentah dari Prisma/Next.js.

### ADR-06: Pembatasan Elemen 3D Hanya di Landing Page
- **Keputusan:** React Three Fiber / Spline hanya boleh dimuat di rute publik `/` menggunakan `next/dynamic(..., { ssr: false })` dengan fallback statis. Dashboard (`/dashboard` dst.) dilarang memuat pustaka 3D.
- **Alasan:** Menjaga *bundle size* dashboard kecil, performa tinggi di perangkat menengah/rendah, dan fokus pada keterbacaan angka keuangan.
- **Alternatif yang ditolak:** Memasang latar 3D di seluruh aplikasi (berat, mengganggu aksesibilitas dan performa).

---

## 6. Pemetaan User Story PRD ke Endpoint

| User Story | Deskripsi Singkat | Endpoint / Mekanisme |
|---|---|---|
| US-01 | Daftar akun | `POST /api/v1/auth/register` |
| US-02 | Masuk & Keluar | `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me` |
| US-03 | Perlindungan rute & API | Middleware sesi Next.js + guard `401` di semua endpoint privat |
| US-04 | CRUD Dompet | `GET/POST /api/v1/wallets`, `GET/PATCH/DELETE /api/v1/wallets/{id}` |
| US-05 | CRUD Kategori | `GET/POST /api/v1/categories`, `PATCH/DELETE /api/v1/categories/{id}` |
| US-06 & US-07 | CRUD & Filter Transaksi | `GET/POST /api/v1/transactions`, `GET/PATCH/DELETE /api/v1/transactions/{id}` |
| US-08 | Ringkasan & Grafik Dashboard | `GET /api/v1/dashboard/summary` |
| US-09 | Landing Page 3D | Rute publik `/` (RSC + Client 3D *lazy-load*) |

---

## 7. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Kalkulasi saldo pakai JS `number` | Selisih nominal / pembulatan salah | Wajib pakai Prisma `Decimal` + helper `src/lib/money.ts` + unit test khusus presisi desimal. |
| Kebocoran data antar user (IDOR) | User A melihat/mengubah data User B | Semua fungsi di `src/services/*` wajib menerima `userId` dari sesi server dan selalu menyertakan `where: { id, userId }`. |
| Bundle 3D memperlambat aplikasi | Skor Lighthouse turun drastis | Isolasi di `components/landing/`, `dynamic import` tanpa SSR, fallback gambar/gradient statis. |
| Penghapusan dompet/kategori yang masih punya transaksi | Error integritas relasi atau data yatim | Tolak penghapusan dengan `409 Conflict` jika masih ada transaksi terkait (atau minta pengguna memindahkan/menghapus transaksi dulu). |
