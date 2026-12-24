# DESIGN.md — Arsitektur Sistem Desain MyFinancial (v2.0)

> **Status Workflow (`referensi/design.txt`):** **v2.0 LENGKAP — Tahap 0, 1, 2, 3, 3.5 (24 Ikon Kustom), & 4 Selesai** *(Siap sebagai sumber kebenaran UI/UX untuk implementasi Fase 2–3 setelah persetujuan Gate 1)*.
> **Tanggal Revisi:** 2026-12-24
> **Nama Proyek:** MyFinancial (Web-App MVP, modular REST-ready untuk ekspansi Mobile APK)
> **Target Pengguna (dari `docs/PRD.md`):** Pengguna pribadi (pelajar, pekerja, freelancer) di Indonesia (`IDR`, format `id-ID`, Bahasa Indonesia) yang memantau saldo lintas dompet/rekening dan arus kas harian/bulanan di Light Mode maupun Dark Mode.
> **Tech Stack UI:** Next.js (App Router, React + TypeScript `strict`), Tailwind CSS, `shadcn/ui`, `lucide-react`, Motion, Recharts / Tremor, serta Three.js (React Three Fiber / WebGL ringan) **khusus Landing Page `/`**.
> **AI Image Generator:** Nano Banana (Gemini)
> **Referensi Visual Resmi (`referensi/`):**
> 1. `referensi/dashboar-screenshot1.png` *(Screenshot 1 — Dashboard Utama)*
> 2. `referensi/cashflow-screenshot2.png` *(Screenshot 2 — Cash Flow / Arus Kas)*
> 3. `referensi/expense&saving-screenshot3.png` *(Screenshot 3 — Expenses & Savings)*
> 4. `referensi/report-screenshot4.png` *(Screenshot 4 — Modal Reports)*
> 5. `referensi/glass.jpg` *(Referensi Material Akrilik / Frosted Glass untuk Modal Screenshot 4)*

---

## Ringkasan Keputusan Kustomisasi Pengguna (Wajib Dipatuhi)

Seluruh DNA visual diturunkan langsung dari 5 gambar referensi di atas dengan **penyesuaian eksplisit** dari pemilik proyek:
1. **Topbar Kiri (Berlaku di Screenshot 1, 2, 3):**
   - **Hapus/abaikan** pill `AI Agents` dan `Recommendations` dari topbar (kedua fitur ini disiapkan sebagai **slot ikon khusus di sidebar kiri** untuk fase pengembangan lanjutan).
   - **Tetapkan pill/sizebox `Expenses` sendirian di kiri atas, menempel tepat di samping logo**, dengan **lebar diperpanjang ke kanan** (*wide pill / quick-access expense bar*).
2. **Grafik Cash Flow (Screenshot 1):**
   - Tidak memakai dot-matrix bar bawaan Cash Flow pada Screenshot 1; **mengadopsi gaya grafik `Today's Financial Health`** (kolom vertikal pita warna pastel transparan + badge/pill kategori di puncak kolom + garis tren terhubung dengan titik node di atasnya).
3. **Warna Utama & Gradasi Background:**
   - **Color Main:** Tetap mempertahankan keluarga **Deep Fintech Teal** dari referensi.
   - **Gradasi Background:** Mengganti latar bawah putih polos pada referensi menjadi **gradasi lembut non-putih** (*soft sage-mist / cool eucalyptus tint* di Light Mode dan *deep forest-slate gradient* di Dark Mode) agar transisi dari *top ambient wash* ke dasar halaman terasa menyatu, lembut di mata, dan memberi kontras alami bagi kartu putih maupun kartu akrilik.
4. **Gaya Modal/Card di Screenshot 4 (`Reports` & Dialog Lainnya):**
   - Mengubah kartu modal solid putih menjadi gaya **Akrilik / Frosted Glass** mengacu pada `referensi/glass.jpg` (permukaan kaca buram transparan, `backdrop-blur` kuat, garis tepi *specular highlight* `1px`, tetap lulus kontras teks WCAG AA `>= 4.5:1`).
5. **3D Ringan (Landing Page Only):**
   - Prioritas 3D interaktif hanya di **Landing Page (`/`)** menggunakan **Three.js (React Three Fiber) / WebGL ringan** (geometri prosedural/shader hemat GPU, *lazy-loaded* dengan `ssr: false`, `dpr={[1, 1.5]}`, serta fallback gambar statis). **Dilarang keras** memuat pustaka 3D di `/dashboard` dan halaman privat.

---

# TAHAP 0: Visual Reference Audit & DNA Extraction

## 0.1 Color DNA (Audit & Adaptasi)

### A. Temuan Asli dari Screenshot 1–4 & `glass.jpg`
- **Polaritas Referensi:** Screenshot 1–4 murni **Light Mode**; `glass.jpg` mendemonstrasikan material kaca buram baik di latar gelap (*deep purple/night sky*) maupun latar netral terang.
- **Warna Dominan (Brand/Main Teal):**
  - Hero Teal Dark: `#1F6E65` – `#2C7F75` (dipakai pada Hero KPI Card, tombol CTA utama, dan item aktif sidebar).
  - Top Ambient Wash: gradasi *aqua-mint* lembut (`#6EC6BE` → `#A8DDD7` → memudar ke bawah).
- **Surface & Netral pada Referensi:**
  - Kartu utama: `#FFFFFF` (solid bersih).
  - Inner row / sub-card: `#F5F7F7` – `#F7F8F9`.
  - Teks utama: `#0B1211` (hampir hitam dengan undertone teal dingin).
  - Teks sekunder / axis: `#6B7878`.
  - Tooltip melayang & pill bulan aktif (`DEC`): `#0F1716` dengan teks `#FFFFFF`.
- **Warna Chart & Status Semantik pada Referensi:**
  - *Today's Financial Health* (4 pita warna pastel lembut):
    - Band 1 (Liquidity / Saldo): Teal lembut `#2C7F75` (pita transparan `rgba(44, 127, 117, 0.16)`).
    - Band 2 (Revenue / Pemasukan): Warm Amber-Gold `#E0B422` (pita transparan `rgba(224, 180, 34, 0.16)`).
    - Band 3 (Expense / Pengeluaran): Coral Red `#EF4444` / `#E5484D` (pita transparan `rgba(239, 68, 68, 0.15)`).
    - Band 4 (Risk / Cadangan): Warm Orange `#F59E0B` (pita transparan `rgba(245, 158, 11, 0.16)`).
  - *Delta Badges:* Positif (background mint tipis `#E3F5F2`, teks teal gelap `#1D685F`), Negatif (background rose tipis `#FDECEC`, teks crimson `#C53030`).

### B. Penyesuaian Color DNA untuk MyFinancial (Sesuai Request User)
1. **Revisi Gradasi Canvas (Non-Putih Lembut — Light Mode):**
   - Alih-alih turun ke `#FFFFFF`, latar halaman menggunakan gradasi lembut bertingkat:
     - Atas (*Ambient Wash*): `#8FD3CC` / `#B6E2DD` (soft seafoam mint)
     - Tengah: `#DCECE9` (soft sage mist)
     - Bawah (*Canvas Base*): `#E6EFED` – `#EBF2F0` (soft eucalyptus-pearl, **bukan putih polos** `#FFFFFF`)
   - Efeknya: kartu konten `#FFFFFF` langsung "terangkat" secara alami tanpa butuh bayangan berat.
2. **Adaptasi Dark Mode (*Deep Forest Slate* — Harmonis dengan Suhu Warna Dingin Referensi):**
   - Canvas Gradient: `#0B1E1C` (atas, subtle teal glow) → `#0A1413` (tengah) → `#080F0E` (bawah).
   - Card Surface: `#111D1B`, Inner Surface: `#172724`, Main Teal (dinaikkan kecerahannya agar kontras WCAG AA): `#3FB2A4`.
3. **Material Akrilik / Frosted Glass (Adaptasi `glass.jpg` untuk Screenshot 4 & Modal):**
   - **Light Mode Acrylic:** `rgba(245, 251, 250, 0.62)` + `backdrop-filter: blur(24px) saturate(160%)` + border `1px solid rgba(255, 255, 255, 0.72)` + *inner specular highlight* di tepi atas-kiri + backdrop overlay gelap tipis `rgba(10, 28, 26, 0.28)` agar teks gelap (`#0B1211`) lulus kontras WCAG AA (`> 7:1`).
   - **Dark Mode Acrylic:** `rgba(16, 30, 28, 0.58)` + `backdrop-filter: blur(24px) saturate(160%)` + border `1px solid rgba(255, 255, 255, 0.22)` + teks `#F1F7F6` (kontras `> 9:1`).

---

## 0.2 Typography DNA

- **Karakter Font Referensi:** *Geometric Sans-Serif* modern dengan kurva huruf bulat-bersih (terlihat jelas pada huruf `a`, `g`, `e`, angka `$684K`, `+24.6%`, `Cash Is Strong`).
- **Rekomendasi Google Fonts (Open-Source, `next/font/google`):**
  - **Primary UI & Headings:** **`Outfit`** (paling identik secara geometris dan proporsi dengan referensi; bobot `400`, `500`, `600`, `700`).
  - **Alternatif cadangan:** `Plus Jakarta Sans` (jika dibutuhkan fallback lokal).
- **Aturan Angka Finansial:** Wajib `font-variant-numeric: tabular-nums` (`tabular-nums`) untuk seluruh nominal Rupiah (`Rp 12.450.000`), persentase delta, dan label sumbu grafik agar angka tidak bergeser saat berubah atau sejajar dalam tabel.
- **Rasio Kontras Ukuran & Letter-Spacing:**
  - Page Heading (`h1`, mis. *"Keuangan Terlihat Sehat"*): `36px–40px`, `font-medium (500)`, `tracking-[-0.02em]`, `leading-[1.15]`.
  - Hero KPI Value (`Rp 28.400.000`): `28px–34px`, `font-semibold (600)`, `tracking-[-0.02em]`.
  - Standard KPI Value (`Rp 6.840.000`): `22px–26px`, `font-semibold (600)`, `tracking-[-0.015em]`.
  - Card Title (`h2`, mis. *"Cash Flow"*, *"Pengeluaran per Kategori"*): `17px–18px`, `font-medium (500)`, `tracking-[-0.01em]`.
  - Body / Table / Button: `14px`, `font-normal (400)` / `font-medium (500)`.
  - Micro Label / Chart Axis / Delta Badge: `11px–12px`, `font-medium (500)`.

---

## 0.3 Geometry & Elevation

| Elemen | DNA dari Referensi | Karakter Border & Shadow |
|---|---|---|
| **Bento Card Utama** | *Soft rounded besar* (`24px` / `rounded-3xl`) | Border sangat halus (`1px solid rgba(11,18,17,0.05)`), elevasi hampir *flat* dengan shadow lembut saat hover. |
| **Hero Teal Card** | `24px`, gradasi teal diagonal + pola *subtle dot-grid* + garis grafik putih bercahaya (*glowing node*) | Elevasi sedikit lebih menonjol dengan soft teal shadow. |
| **Inner Row / Sub-Card** | `14px–16px` (`rounded-2xl`), latar abu-mint lembut | Tanpa shadow; kontras lewat permukaan warna. |
| **Icon Tile (di dalam kartu/list)** | Kotak lembut `36×36px` – `40×40px`, radius `10px–12px` (`rounded-xl`) | Border tipis `1px` atau background `--surface-2`. |
| **Topbar Pills, CTA & Sidebar Rail** | *Full Pill / Circle* (`9999px` / `rounded-full`), tombol sidebar bulat `44×44px` | Efek *light glass* (`rgba(255,255,255,0.55)` + `blur(10px)`). Item aktif: solid Deep Teal + soft glow. |
| **Modal / Dialog (Screenshot 4 + `glass.jpg`)** | Radius `24px–28px` | **Frosted Acrylic Glass**: transparan buram + border *specular* `1px` terang + bayangan menyebar (*diffused ambient shadow*) di atas backdrop halaman yang di-blur (`backdrop-blur-md`). |

---

## 0.4 Layout & Density

- **Kepadatan Informasi:** **Airy / Luas** (*generous whitespace*). Padding kartu `20px–24px`, jarak antar kartu Bento `12px–16px` (`gap-3` / `gap-4`), sehingga angka keuangan mudah dipindai dalam 2 detik.
- **Arsitektur Shell Global (Konsisten di Screenshot 1, 2, 3):**
  - **Topbar:**
    - **Kiri:** Logo MyFinancial + **1 wide pill `Expenses`** (menempel tepat di samping logo, diperlebar ke kanan — menampilkan akses cepat/ringkasan singkat pengeluaran bulan ini). *Tanpa pill `AI Agents` & `Recommendations`.*
    - **Kanan:** Theme Toggle (Light/Dark), Profil Pengguna (avatar bulat + nama + peran/label + chevron dropdown), tombol notifikasi (bulat glass), tombol pengaturan (bulat glass).
  - **Left Floating Icon Rail (Desktop `>= 1024px`):**
    - Tombol-tombol bulat melayang tanpa sidebar kotak penuh.
    - Urutan slot ikon:
      1. `Dashboard` (`/dashboard`) — aktif di Screenshot 1
      2. `Transaksi` (`/transactions`)
      3. `Arus Kas / Cash Flow` (`/cashflow` atau tab di dashboard) — pola Screenshot 2
      4. `Dompet / Rekening` (`/wallets`)
      5. `Pengeluaran & Tabungan` (`/expenses` / `/categories`) — pola Screenshot 3
      6. `Laporan / Reports` (memicu Modal Akrilik pola Screenshot 4)
      7. *(Slot Terpesan Pasca-MVP — dipindah dari topbar):* `AI Assistant` & `Recommendations` (ditandai non-aktif / *coming soon* saat MVP, agar struktur sidebar sudah siap tanpa merombak layout).
    - **Mobile (`< 1024px`):** Berubah menjadi **Floating Bottom Pill Dock** (`rounded-full`, akrilik/glass blur).
- **Pemetaan Grid Halaman:**
  - **Dashboard Utama (adaptasi Screenshot 1):**
    - Row 1 (`12 col`): Kiri (`6 col`) **Cash Flow** (*menggunakan gaya grafik `Today's Financial Health`*: pita kolom warna pastel vertikal + badge kategori + garis tren terhubung); Kanan (`6 col`) grid `2×2` berisi 1 Hero Teal Card (**Total Saldo**) + 3 KPI Sparkline Cards (**Pemasukan**, **Arus Kas Bersih**, **Pengeluaran**).
    - Row 2 (`12 col`): 3 kartu sejajar (`4 + 4 + 4 col`) → **Ringkasan Dompet** (gaya list rounded seperti *AI Insights*), **Kesehatan Finansial / Distribusi Kategori** (gaya pita/donut), **Transaksi Terbaru** (gaya bersih seperti *Upcoming Payments* + tautan *Lihat Semua*).
  - **Halaman Arus Kas (adaptasi Screenshot 2):**
    - Row 1: 4 kartu KPI sejajar (`1 Hero Teal + 3 White`).
    - Row 2: Kiri (`8 col`) *Cash Flow Tracker* (stem/lollipop chart + pill bulan aktif + persentase besar); Kanan (`4 col`) *Ringkasan Proyeksi / Dompet*.
    - Row 3: Panel interaktif lebar penuh (untuk filter/simulasi atau tabel arus kas).
  - **Halaman Pengeluaran & Kategori (adaptasi Screenshot 3):**
    - Row 1: 4 kartu KPI sejajar (`1 Hero Teal + 3 White`).
    - Row 2: Kiri (`8 col`) *Expenses By Category* (bar chart arsiran diagonal teal + bar aktif solid gelap + tooltip pill gelap); Kanan (`4 col`) *Kategori Terbesar / Catatan Hemat*.
    - Row 3: Kiri (`4 col`) *Share per Kategori* (progress bar arsiran diagonal); Kanan (`8 col`) *Tren Pengeluaran* (summary + line chart bersih).
  - **Modal Reports & Dialog Aksi (adaptasi Screenshot 4 + `glass.jpg`):**
    - Overlay terpusat bergaya **Akrilik Frosted Glass**, daftar opsi kartu bertumpuk (item terpilih ber-border teal lembut), tombol sekunder `Batal` + CTA pill teal.

---

## 0.5 Visual Asset DNA

- **Gaya Ikon:** *Outline minimalist* dengan ketebalan garis seragam (`1.5px–1.75px`), ujung membulat (*rounded stroke caps & joins*), tanpa warna solid mencolok (monokrom `#2C3E3D` / `#FFFFFF` saat aktif).
- **Avatar & Profil:** Foto lingkaran bersih `36×36px` dengan ring tipis putih/glass.
- **Aksen Dekoratif Kartu:** Pada kartu *AI Insights* (Screenshot 1) dan *Forecast* (Screenshot 2), terdapat *soft blurred botanical/light wash* sangat tipis di tepi atas kartu (opasitas rendah `~15–20%`, memudar mulus ke putih) yang memberi sentuhan organik-tenang.
- **Visual 3D (Khusus Landing Page `/`):** Mengikuti DNA warna *Deep Teal + Frosted Acrylic Glass* (`glass.jpg`), objek 3D di Landing Page berupa kartu/koin/prisma finansial bergaya **frosted acrylic glass + subtle teal lighting** yang ringan dijalankan via Three.js / WebGL.

---

# TAHAP 1: Resource Alignment & Asset Sourcing Pipeline

## 1.1 Open-Source & Free Library Mapping

| Kategori Aset | Library / Sumber Pilihan | Alasan Kecocokan DNA | Aturan Pemakaian & Ukuran |
|---|---|---|---|
| **Ikon UI Utama (24 Ikon Kustom)** | **MyFinancial Custom Monoline Set** (`referensi/Hasil-prompt-Banana/icons/`) | 100% kustom hasil Nano Banana (3 sheet × 8 ikon), garis *monoline rounded* bersih & seragam, bukan ikon generik AI. | Saat Fase 2 dipotong & dikonversi ke `.svg` (`viewBox="0 0 24 24"`, `currentColor`) di `public/icons/` / `src/components/icons/`. Ukuran baku: **`16px`** (teks/badge), **`20px`** (tombol/input/list/kategori), **`24px`** (sidebar/bottom dock). |
| **Ikon Utility Mikro (Fallback)** | **`lucide-react`** *(selektif)* | Hanya dipakai untuk *micro-glyph* kontrol bawaan UI (`ChevronDown`, `X`, `Check`, `Loader2`, `AlertCircle`) dan fallback jika ikon kustom belum tersedia. | `strokeWidth={1.75}` agar ketebalan optik menyatu dengan 24 ikon kustom. *Font-Awesome tidak dimuat.* |
| **Avatar Profil Default / Dummy** | **DiceBear (`notionists-neutral` / `initials`)** atau **UI Avatars** | Bersih, profesional, ringan (SVG), tidak bergantung pada foto stok berisiko *broken link*. | Ukuran `36×36px` (`rounded-full`) di topbar kanan; fallback otomatis ke 2 huruf inisial nama pengguna berlatar soft teal. |
| **Grafik Keuangan** | **Recharts** *(dikunci Gate 1)* | Sangat fleksibel untuk `ComposedChart` — bisa memadukan *area chart gradient lembut + bar chart lembut* dalam satu kartu sesuai Design Tokens, *custom SVG pattern* (arsiran diagonal SS 3), *ReferenceArea* (pita warna pastel gaya `Today's Financial Health`), *lollipop/stem* (SS 2), dan sparkline (SS 1). | Wajib responsif (`ResponsiveContainer`), tooltip pill gelap `#0F1716`, angka `tabular-nums`, dan kontras/keterbacaan tetap tinggi. |
| **Mikro-Animasi** | **Motion** (`motion/react`) | Transisi angka, *stagger* kartu bento, dan buka/tutup modal akrilik lebih ringan daripada memuat banyak file Lottie. | Durasi `150–250ms`, wajib hormati `useReducedMotion()`. |
| **3D Interaktif (Landing Page Only)** | **Three.js (`@react-three/fiber` + `@react-three/drei`)** | Dapat merender kartu finansial *frosted glass* / bentuk geometris organik ringan secara prosedural (tanpa file model `.glb` berat) dengan kontrol FPS/DPR ketat. | **Hanya di `/`**, dimuat via `next/dynamic(..., { ssr: false })`, `dpr={[1, 1.5]}`, otomatis fallback ke gambar statis `.webp` jika WebGL tidak tersedia atau `prefers-reduced-motion` aktif. |

---

## 1.2 Custom AI Asset Pipeline (Nano Banana — Gemini)

### Visual Style Lock (Wajib Diterapkan di Semua Prompt)
> **Art Direction Lock:** *Calm Modern Fintech Aesthetic — soft mint-teal (`#2C7F75`, `#8FD3CC`), soft sage-mist (`#E6EFED`), warm neutral ivory highlights, frosted acrylic glass translucency with crisp specular white rim lighting, minimal clean composition, airy studio lighting, ultra-smooth gradients. STRICTLY NO text, NO letters, NO numbers, NO logos, NO watermarks, NO cluttered details.*

### Prompt Siap Pakai (Nano Banana)

1. **`MF-WASH-01` — Soft Header Wash untuk Kartu Ringkasan / Insight**
   - **Prompt:**
     > `Abstract ultra-soft translucent botanical light wash and gentle frosted glass refraction at the top edge, fading smoothly into pure soft off-white #FFFFFF at the bottom, delicate pale mint teal #8FD3CC and soft warm blush #F3DDD9 hints, very low contrast, dreamy airy minimalist fintech UI card background texture, high-key lighting, clean composition, no text, no letters, no watermark`
   - **Spesifikasi File:** Rasio `16:5`, format `.webp`, target ukuran `< 40KB`.

2. **`MF-EMPTY-01` — Ilustrasi Empty State (Belum Ada Transaksi / Dompet)**
   - **Prompt:**
     > `Minimalist 3D frosted acrylic glass wallet and floating translucent coin icon, soft matte glassmorphism material with crisp white specular edges, deep fintech teal #2C7F75 inner glow and soft seafoam mint #A8DDD7 accent, floating gently in center on a clean solid soft eucalyptus-mist background #E6EFED, soft diffused studio lighting, modern calm fintech product design, centered with generous negative space, no text, no numbers, no watermark`
   - **Spesifikasi File:** Rasio `4:3`, format `.webp`, target ukuran `< 80KB`.

3. **`MF-HERO-3D-FALLBACK` — Visual Statis Fallback 3D Landing Page (`/`)**
   - **Prompt:**
     > `Ultra-clean minimalist 3D frosted acrylic glass financial dashboard cards and translucent geometric prisms floating at a gentle isometric angle, crisp 1px luminous glass edges like frosted acrylic mockup, glowing deep teal #2C7F75 and soft mint #7CCAC2 ambient light refractions against a soft sage-teal gradient background #DCECE9, subtle studio depth of field, calm modern fintech hero visual, zero text, zero numbers, no logos, no watermark`
   - **Spesifikasi File:** Rasio `16:10`, format `.webp`, target ukuran `< 140KB`.

4. **`MF-HERO-3D-FALLBACK-DARK` — Visual Statis Fallback 3D Landing Page (Dark Mode)**
   - **Prompt:**
     > `Ultra-clean minimalist 3D frosted acrylic glass financial cards and translucent geometric prisms floating at a gentle isometric angle, crisp luminous white-teal specular edges, subtle aurora glow of emerald teal #3FB2A4 and deep forest slate #0B1E1C background, moody calm modern fintech hero visual, glassmorphism acrylic texture, zero text, zero numbers, no logos, no watermark`
   - **Spesifikasi File:** Rasio `16:10`, format `.webp`, target ukuran `< 140KB`.

---

## 1.3 Asset Manifest & Fallback Table

> **Status Verifikasi Aset Nano Banana (`2026-12-24`):**
> - **4 Aset Visual (`referensi/Hasil-prompt-Banana/`):** Telah diaudit visual (**LOLOS**). Saat Fase 2, keempat `.jpeg` mentah (`~1.0–1.5 MB`) dikonversi ke `.webp` (`< 40–140 KB`) di `public/images/`.
> - **3 Icon Sheet / 24 Ikon Kustom (`referensi/Hasil-prompt-Banana/icons/`):** Telah diaudit visual (**LOLOS** — 8 ikon per sheet, garis *monoline rounded* tajam, latar putih bersih, tanpa teks/artefak). Saat Fase 2, ke-24 ikon akan dipotong, di-vectorize ke `.svg` (`currentColor`), dan dinormalisasi `viewBox="0 0 24 24"` agar otomatis beradaptasi dengan Light Mode, Dark Mode, dan warna Teal aktif.

| ID Aset | Kegunaan | Referensi Gaya (dari Screenshot) | Jalur & Status | Rasio Aspek | Target Path File | Fallback UI |
|---|---|---|---|---|---|---|
| `MF-ICON-SHEET-1` | 8 Ikon Navigasi Sidebar & Topbar (`dashboard`, `transactions`, `cashflow`, `wallets`, `expenses`, `reports`, `ai-assistant`, `recommendations`) | Ikon *monoline outline* bersih Screenshot 1–4 | AI Gen (`referensi/Hasil-prompt-Banana/icons/`) — **Terverifikasi** *(slice → `.svg` di Fase 2)* | `1:1` (`20/24px`) | `public/icons/nav-*.svg` & `src/components/icons/` | `lucide-react` (`strokeWidth={1.75}`) |
| `MF-ICON-SHEET-2` | 8 Ikon Aksi, Header & Sistem (`add-plus`, `calendar`, `notification`, `settings`, `sun`, `moon`, `download`, `logout`) | Ikon *monoline outline* bersih Screenshot 1–4 | AI Gen (`referensi/Hasil-prompt-Banana/icons/`) — **Terverifikasi** *(slice → `.svg` di Fase 2)* | `1:1` (`16/20px`) | `public/icons/act-*.svg` & `src/components/icons/` | `lucide-react` (`strokeWidth={1.75}`) |
| `MF-ICON-SHEET-3` | 8 Ikon Kategori Keuangan & Dompet (`cat-salary`, `cat-food`, `cat-transport`, `cat-bills`, `cat-shopping`, `cat-health`, `wallet-bank`, `wallet-ewallet`) | Ikon *monoline outline* bersih Screenshot 1–4 | AI Gen (`referensi/Hasil-prompt-Banana/icons/`) — **Terverifikasi** *(slice → `.svg` + samakan bobot stroke di Fase 2)* | `1:1` (`20px`) | `public/icons/cat-*.svg` & `src/components/icons/` | `lucide-react` (`strokeWidth={1.75}`) |
| `MF-AVATAR-USER` | Foto profil pengguna di topbar kanan | Avatar bulat topbar kanan Screenshot 1–3 | Library (`DiceBear` / inisial lokal) — **Siap** | `1:1` (`36×36px`) | Komponen `<UserAvatar />` | Lingkaran `--primary` dengan 2 huruf inisial nama user |
| `MF-WASH-01` | Dekorasi tipis bagian atas kartu Insight / Dompet | *Soft header wash* pada *AI Insights* (SS 1) & *Forecast* (SS 2) | AI Gen (`referensi/Hasil-prompt-Banana/`) — **Terverifikasi** *(kompres `.jpeg` 1.0 MB → `.webp` `< 40KB`)* | `16:5` | `public/images/card-header-wash.webp` | CSS `radial-gradient` mint-teal sangat tipis (`opacity: 0.15`) |
| `MF-EMPTY-01` | Visual saat daftar transaksi/dompet masih kosong | Material akrilik `glass.jpg` + palet teal SS 1 | AI Gen (`referensi/Hasil-prompt-Banana/`) — **Terverifikasi** *(kompres `.jpeg` 1.2 MB → `.webp` `< 80KB`)* | `4:3` | `public/images/empty-state-finance.webp` | Lingkaran frosted glass + ikon kustom `wallets` (`32px`) |
| `MF-HERO-3D-SCENE` | Visual 3D interaktif utama di Landing Page (`/`) | Material akrilik `glass.jpg` + palet SS 1 | Library (`@react-three/fiber` WebGL prosedural ringan) — **Fase 3** | `16:10` | `src/components/landing/HeroScene3D.tsx` | Otomatis render `MF-HERO-3D-FALLBACK` / `DARK` |
| `MF-HERO-3D-FALLBACK` | Fallback statis Landing Page (Light Mode / perangkat lemah) | Material akrilik `glass.jpg` + palet SS 1 | AI Gen (`referensi/Hasil-prompt-Banana/`) — **Terverifikasi** *(kompres `.jpeg` 1.2 MB → `.webp` `< 140KB`)* | `16:10` | `public/images/hero-3d-fallback-light.webp` | CSS animated frosted glass card mockup (tanpa WebGL) |
| `MF-HERO-3D-FALLBACK-DARK` | Fallback statis Landing Page (Dark Mode / perangkat lemah) | Material akrilik gelap `glass.jpg` + adaptasi Dark Mode | AI Gen (`referensi/Hasil-prompt-Banana/`) — **Terverifikasi** *(kompres `.jpeg` 1.5 MB → `.webp` `< 140KB`)* | `16:10` | `public/images/hero-3d-fallback-dark.webp` | CSS animated dark frosted glass card mockup |

---

# TAHAP 2: Foundations & Design Tokens (Single Source of Truth)

Seluruh warna, tipografi, spasi (grid `4px / 8px`), radius, elevasi, dan material **Frosted Acrylic Glass** di bawah ini menjadi satu-satunya sumber kebenaran untuk kode Tailwind CSS dan `shadcn/ui`. **Dilarang menulis kode warna hex acak (*hardcoded*) di dalam komponen.**

## 2.1 Verifikasi Kontras WCAG AA (Minimal `4.5:1` Teks Normal, `3:1` Teks Besar/UI)

| Pasangan Teks & Latar | Light Mode | Perkiraan Rasio | Dark Mode | Perkiraan Rasio | Status |
|---|---|---|---|---|---|
| Teks Utama di atas Kartu | `#0B1211` di `#FFFFFF` | `18.6:1` | `#F1F7F6` di `#111D1B` | `15.8:1` | **AAA** |
| Teks Sekunder di atas Kartu | `#4B5E5C` di `#FFFFFF` | `6.8:1` | `#9BB2AF` di `#111D1B` | `7.6:1` | **AA+** |
| Teks di atas Primary CTA / Hero | `#FFFFFF` di `#236D64` | `5.9:1` | `#061311` di `#3FB2A4` | `7.9:1` | **AA+** |
| Badge Income (Positif) | `#175951` di `#E1F4F1` | `7.2:1` | `#6EE7B7` di `#123029` | `9.1:1` | **AAA** |
| Badge Expense (Negatif) | `#B4232C` di `#FDECEC` | `5.8:1` | `#FDA4AF` di `#35191D` | `7.8:1` | **AA+** |
| Teks di atas Modal Akrilik | `#0B1211` di `rgba(245,251,250,0.63)` + backdrop blur | `> 8.5:1` | `#F1F7F6` di `rgba(16,30,28,0.59)` + backdrop blur | `> 9.5:1` | **AAA** |

> **Catatan Aksesibilitas:** Warna tombol utama Light Mode sedikit diperdalam ke `#236D64` (dari `#2C7F75` yang berada di batas `~4.8:1`) untuk teks putih agar tetap nyaman di segala jenis layar, sementara `#2C7F75` tetap dipakai sebagai aksen gradasi Hero Card dan garis grafik.

---

## 2.2 CSS Variables (`src/app/globals.css`)

```css
/* ==========================================================================
   MyFinancial Design Tokens — Single Source of Truth (Tahap 2)
   Selaras dengan shadcn/ui + Tailwind CSS + Material Akrilik (glass.jpg)
   ========================================================================== */

:root {
  /* 1. Canvas & Ambient Gradient (Non-Putih Lembut — Request User) */
  --bg-canvas: #E6EFED;
  --bg-canvas-wash: linear-gradient(
    180deg,
    #8FD3CC 0%,
    #C2E6E1 22%,
    #DCECE9 52%,
    #E6EFED 100%
  );

  /* 2. Surfaces & Borders */
  --surface-card: #FFFFFF;
  --surface-subtle: #F3F7F6;
  --surface-hover: #EBF2F0;
  --border-subtle: rgba(11, 18, 17, 0.07);
  --border-input: rgba(11, 18, 17, 0.14);

  /* 3. Brand Primary (Deep Fintech Teal) */
  --primary: #236D64;
  --primary-accent: #2C7F75;
  --primary-hover: #1B5750;
  --primary-soft: rgba(44, 127, 117, 0.12);
  --primary-foreground: #FFFFFF;

  /* Hero KPI Card Gradient */
  --hero-card-bg:
    radial-gradient(120% 140% at 0% 0%, rgba(255, 255, 255, 0.24), transparent 46%),
    linear-gradient(135deg, #3D948A 0%, #247269 52%, #19534C 100%);

  /* 4. Typography Neutrals */
  --foreground: #0B1211;
  --foreground-secondary: #374A48;
  --muted-foreground: #4B5E5C;

  /* 5. Semantic Status (Harmonis Suhu Dingin) */
  --income: #175951;
  --income-bg: #E1F4F1;
  --expense: #B4232C;
  --expense-accent: #E5484D;
  --expense-bg: #FDECEC;
  --warning: #9A5B00;
  --warning-bg: #FEF3DC;

  /* 6. Chart Tokens (Termasuk Gaya Today's Financial Health) */
  --chart-band-liquidity: rgba(44, 127, 117, 0.16);
  --chart-band-revenue: rgba(224, 180, 34, 0.18);
  --chart-band-expense: rgba(229, 72, 77, 0.15);
  --chart-band-risk: rgba(245, 158, 11, 0.17);
  --chart-1: #2C7F75; /* Teal / Aktual */
  --chart-2: #E0B422; /* Warm Gold / Pemasukan */
  --chart-3: #E5484D; /* Coral / Pengeluaran */
  --chart-4: #F59E0B; /* Amber / Cadangan / Forecast */
  --chart-5: #6366F1; /* Indigo / Kategori Tambahan */
  --chart-muted: #CBD6D4;
  --tooltip-bg: #0F1716;
  --tooltip-fg: #FFFFFF;

  /* 7. Glass Pills (Topbar & Floating Rail) */
  --glass-pill-bg: rgba(255, 255, 255, 0.58);
  --glass-pill-border: rgba(255, 255, 255, 0.78);

  /* 8. Frosted Acrylic Modal (Screenshot 4 + glass.jpg — Revisi Transparansi -8%) */
  --acrylic-bg: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.70) 0%,
    rgba(238, 248, 246, 0.56) 100%
  );
  --acrylic-border: rgba(255, 255, 255, 0.75);
  --acrylic-inner-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.86);
  --acrylic-backdrop: rgba(11, 28, 26, 0.26);
  --acrylic-blur: 26px;

  /* 9. Radius & Elevation */
  --radius-card: 1.5rem;    /* 24px */
  --radius-modal: 1.75rem;  /* 28px */
  --radius-inner: 1rem;     /* 16px */
  --radius-input: 0.875rem; /* 14px */
  --radius-tile: 0.75rem;   /* 12px */
  --radius-pill: 9999px;

  --shadow-card: 0 2px 10px rgba(15, 45, 42, 0.04);
  --shadow-card-hover: 0 10px 28px rgba(15, 45, 42, 0.09);
  --shadow-primary-glow: 0 6px 18px rgba(35, 109, 100, 0.28);
  --shadow-acrylic: 0 24px 64px rgba(10, 32, 30, 0.18);

  /* 10. Mapping Kompatibilitas shadcn/ui */
  --background: var(--bg-canvas);
  --card: var(--surface-card);
  --card-foreground: var(--foreground);
  --popover: var(--surface-card);
  --popover-foreground: var(--foreground);
  --secondary: var(--surface-subtle);
  --secondary-foreground: var(--foreground);
  --muted: var(--surface-subtle);
  --accent: var(--surface-hover);
  --accent-foreground: var(--foreground);
  --destructive: var(--expense);
  --destructive-foreground: #FFFFFF;
  --border: var(--border-subtle);
  --input: var(--border-input);
  --ring: var(--primary);
}

.dark {
  /* 1. Canvas & Ambient Gradient (Deep Forest Slate) */
  --bg-canvas: #080F0E;
  --bg-canvas-wash: linear-gradient(
    180deg,
    #0E2926 0%,
    #0B1B19 28%,
    #091312 58%,
    #080F0E 100%
  );

  /* 2. Surfaces & Borders */
  --surface-card: #111D1B;
  --surface-subtle: #172724;
  --surface-hover: #1E322E;
  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-input: rgba(255, 255, 255, 0.15);

  /* 3. Brand Primary */
  --primary: #3FB2A4;
  --primary-accent: #52C7B9;
  --primary-hover: #329C8F;
  --primary-soft: rgba(63, 178, 164, 0.16);
  --primary-foreground: #061311;

  --hero-card-bg:
    radial-gradient(120% 140% at 0% 0%, rgba(82, 199, 185, 0.28), transparent 50%),
    linear-gradient(135deg, #1E5A53 0%, #15423C 55%, #0E2F2B 100%);

  /* 4. Typography Neutrals */
  --foreground: #F1F7F6;
  --foreground-secondary: #C5D6D3;
  --muted-foreground: #9BB2AF;

  /* 5. Semantic Status */
  --income: #6EE7B7;
  --income-bg: rgba(52, 211, 153, 0.15);
  --expense: #FDA4AF;
  --expense-accent: #FB7185;
  --expense-bg: rgba(251, 113, 133, 0.15);
  --warning: #FCD34D;
  --warning-bg: rgba(251, 191, 36, 0.15);

  /* 6. Chart Tokens */
  --chart-band-liquidity: rgba(63, 178, 164, 0.18);
  --chart-band-revenue: rgba(250, 204, 21, 0.16);
  --chart-band-expense: rgba(251, 113, 133, 0.16);
  --chart-band-risk: rgba(251, 146, 60, 0.16);
  --chart-1: #3FB2A4;
  --chart-2: #FACC15;
  --chart-3: #FB7185;
  --chart-4: #FB923C;
  --chart-5: #818CF8;
  --chart-muted: #2B3D3A;
  --tooltip-bg: #F1F7F6;
  --tooltip-fg: #080F0E;

  /* 7. Glass Pills */
  --glass-pill-bg: rgba(17, 29, 27, 0.68);
  --glass-pill-border: rgba(255, 255, 255, 0.14);

  /* 8. Frosted Acrylic Modal (Dark — glass.jpg — Revisi Transparansi -8%) */
  --acrylic-bg: linear-gradient(
    135deg,
    rgba(24, 44, 41, 0.64) 0%,
    rgba(13, 25, 23, 0.54) 100%
  );
  --acrylic-border: rgba(255, 255, 255, 0.18);
  --acrylic-inner-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.24);
  --acrylic-backdrop: rgba(3, 8, 7, 0.52);
  --acrylic-blur: 26px;

  /* 9. Elevation */
  --shadow-card: 0 2px 12px rgba(0, 0, 0, 0.28);
  --shadow-card-hover: 0 12px 32px rgba(0, 0, 0, 0.42);
  --shadow-primary-glow: 0 6px 20px rgba(63, 178, 164, 0.26);
  --shadow-acrylic: 0 24px 64px rgba(0, 0, 0, 0.55);
}

/* Utility resmi untuk Modal Akrilik (Screenshot 4 + glass.jpg) */
.surface-acrylic {
  background: var(--acrylic-bg);
  backdrop-filter: blur(var(--acrylic-blur)) saturate(160%);
  -webkit-backdrop-filter: blur(var(--acrylic-blur)) saturate(160%);
  border: 1px solid var(--acrylic-border);
  box-shadow: var(--acrylic-inner-highlight), var(--shadow-acrylic);
}
```

---

## 2.3 Mapping Tailwind CSS (`tailwind.config.ts` / `@theme inline`)

Menggunakan skala spasi kelipatan **`4px / 8px`** (`gap-3` = `12px`, `gap-4` = `16px`, `p-5` = `20px`, `p-6` = `24px`) dan font `Outfit` dari `next/font/google`:

```ts
// Referensi mapping theme untuk Tailwind CSS (mendukung v3 tailwind.config.ts & v4 @theme inline)
export const myFinancialThemeTokens = {
  fontFamily: {
    sans: ["var(--font-outfit)", "ui-sans-serif", "system-ui", "sans-serif"],
  },
  colors: {
    canvas: "var(--bg-canvas)",
    surface: {
      DEFAULT: "var(--surface-card)",
      subtle: "var(--surface-subtle)",
      hover: "var(--surface-hover)",
    },
    primary: {
      DEFAULT: "var(--primary)",
      accent: "var(--primary-accent)",
      hover: "var(--primary-hover)",
      soft: "var(--primary-soft)",
      foreground: "var(--primary-foreground)",
    },
    income: {
      DEFAULT: "var(--income)",
      bg: "var(--income-bg)",
    },
    expense: {
      DEFAULT: "var(--expense)",
      accent: "var(--expense-accent)",
      bg: "var(--expense-bg)",
    },
    warning: {
      DEFAULT: "var(--warning)",
      bg: "var(--warning-bg)",
    },
  },
  borderRadius: {
    card: "var(--radius-card)",
    modal: "var(--radius-modal)",
    inner: "var(--radius-inner)",
    input: "var(--radius-input)",
    tile: "var(--radius-tile)",
    pill: "var(--radius-pill)",
  },
  boxShadow: {
    card: "var(--shadow-card)",
    "card-hover": "var(--shadow-card-hover)",
    "primary-glow": "var(--shadow-primary-glow)",
    acrylic: "var(--shadow-acrylic)",
  },
} as const;
```

---

# TAHAP 3: UI Components (Atoms & Molecules)

Seluruh komponen di bawah dibangun di atas **`shadcn/ui` + Tailwind CSS + Design Tokens Tahap 2**.
**Aturan Wajib Tahap 3:**
1. **Nol *hardcoded hex* atau ukuran acak** — seluruh warna, radius, dan shadow wajib merujuk token (`var(--...)` / kelas Tailwind bertoken).
2. **Aksesibilitas Keyboard & Focus:** Semua elemen interaktif wajib punya ring fokus jelas (`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2`).
3. **Ikon Seragam:** Utama menggunakan **24 Ikon Kustom SVG (`MF-ICON-SHEET-1..3`, `currentColor`)**, ukuran baku `16px` (teks/badge), `20px` (tombol/input/list/kategori), `24px` (sidebar/bottom dock). `lucide-react` (`strokeWidth={1.75}`) hanya untuk *micro-glyph* kontrol (`ChevronDown`, `X`, `Check`, `Loader2`, `AlertCircle`).

---

## 3.1 Matriks Interactive States Global (Berlaku di Semua Komponen)

| State | Perilaku Visual Standar (Menggunakan Token) |
|---|---|
| **`default`** | Warna & elevasi dasar sesuai varian komponen. |
| **`hover`** | Transisi halus `150ms ease-out`: tombol primary ke `--primary-hover` + `--shadow-primary-glow`; kartu ke `--shadow-card-hover`; list item ke `--surface-hover`. |
| **`focus` (`focus-visible`)** | Ring `2px` warna `--ring` dengan `ring-offset-2` agar navigasi keyboard terlihat jelas di Light & Dark Mode. |
| **`active` (pressed / selected)** | Skala mikro `active:scale-[0.98]` pada tombol; item terpilih memakai border `1.5px solid var(--primary)` + latar `--primary-soft`. |
| **`disabled`** | `opacity-50 pointer-events-none cursor-not-allowed`, shadow dihilangkan. |
| **`loading`** | Menampilkan `<Loader2 className="size-4 animate-spin" />` di dalam tombol (teks tetap atau *"Menyimpan..."*) atau `<Skeleton />` berdenyut lembut pada kartu/tabel. |
| **`error`** | Border berubah ke `--expense`, ring fokus ke `--expense`, teks pesan error `12px` berwarna `--expense` dengan ikon `AlertCircle` (`16px`) di bawah field. |

---

## 3.2 Atoms (Komponen Dasar)

### 1. `Button` (`src/components/ui/button.tsx`)
- **Varian:**
  - `primary` (CTA Utama, mis. `+ Catat Transaksi`, `Download CSV`): `rounded-[var(--radius-pill)] bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] hover:shadow-[var(--shadow-primary-glow)]`.
  - `glass` (Aksi Sekunder di Topbar/Header, mis. pemilih bulan): `rounded-[var(--radius-pill)] bg-[var(--glass-pill-bg)] border border-[var(--glass-pill-border)] backdrop-blur-md text-[var(--foreground)] hover:bg-[var(--surface-card)]`.
  - `secondary` (Aksi di dalam kartu/modal): `rounded-[var(--radius-pill)] bg-[var(--surface-subtle)] text-[var(--foreground)] hover:bg-[var(--surface-hover)]`.
  - `ghost` (mis. `Batal` di modal Screenshot 4): `rounded-[var(--radius-pill)] bg-transparent text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]`.
  - `destructive` (Hapus dompet/transaksi): `rounded-[var(--radius-pill)] bg-[var(--expense)] text-white hover:opacity-90`.
  - `icon` (Tombol bulat sidebar/notifikasi): `size-11 rounded-full` (`44×44px`).
- **Ukuran:** `sm` (`h-9 px-4 text-xs`), `md` (`h-10 px-5 text-sm`, default), `lg` (`h-11 px-6 text-sm`).
- **States:** Mendukung penuh `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading` (prop `isLoading?: boolean` otomatis menonaktifkan klik dan menampilkan spinner).

### 2. `Input`, `Select`, `Checkbox`, & `Toggle` (`src/components/ui/input.tsx`, `select.tsx`, `checkbox.tsx`, `switch.tsx`)
- **`Input` & `Select`:**
  - Bentuk: `h-11 rounded-[var(--radius-input)] bg-[var(--surface-subtle)] border border-[var(--border-input)] px-3.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]`.
  - **Varian Nominal Uang (`CurrencyInput`):** Prefix statis `Rp` di kiri (`text-[var(--muted-foreground)]`), nilai memakai `tabular-nums font-medium`, hanya menerima angka/desimal valid sebelum dikirim ke Zod sebagai string desimal (`"150000.00"`).
  - **Error State:** `aria-invalid="true"` → `border-[var(--expense)] bg-[var(--expense-bg)]/30`.
- **`Checkbox`:** Kotak `size-5 rounded-[6px] border-[var(--border-input)]`; saat `checked` menjadi `bg-[var(--primary)] border-[var(--primary)] text-[var(--primary-foreground)]`.
- **`Toggle (Switch)`:** Track pill `h-6 w-11 rounded-full bg-[var(--surface-hover)]`; saat `checked` berubah ke `bg-[var(--primary)]` dengan thumb putih `size-5` bergeser halus (`Motion` / CSS transition).

### 3. `Badge` (`src/components/ui/badge.tsx`)
- Bentuk selalu pill: `rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums inline-flex items-center gap-1`.
- **Varian:**
  - `income` (Delta naik / Pemasukan): `bg-[var(--income-bg)] text-[var(--income)]`.
  - `expense` (Delta turun / Pengeluaran): `bg-[var(--expense-bg)] text-[var(--expense)]`.
  - `warning`: `bg-[var(--warning-bg)] text-[var(--warning)]`.
  - `chart-pill` (Label puncak kolom grafik gaya `Today's Financial Health`): solid warna band (`--chart-1`..`--chart-4`) dengan teks kontras tinggi.

### 4. `Tooltip` (`src/components/ui/tooltip.tsx`)
- Mengikuti gaya tooltip melayang di Screenshot 2 & 3 (`$443K`, `$241K`):
  - `rounded-[var(--radius-tile)] bg-[var(--tooltip-bg)] text-[var(--tooltip-fg)] px-3 py-1.5 text-xs font-medium tabular-nums shadow-lg`.

---

## 3.3 Molecules (Komponen Gabungan)

### 5. `Navbar` / Topbar (`src/components/layout/Topbar.tsx`)
Mengikuti **Aturan Kustomisasi Screenshot 1, 2, 3**:
- **Sisi Kiri:**
  - Logo MyFinancial (`36×36px`) + **1 wide pill `Expenses` menempel tepat di samping logo** (`min-w-[200px] sm:min-w-[260px] h-11 rounded-full bg-[var(--glass-pill-bg)] border border-[var(--glass-pill-border)] backdrop-blur-md px-4 flex items-center justify-between`): menampilkan ikon `Receipt` (`20px`), label `Expenses`, dan ringkasan cepat nominal pengeluaran bulan ini (`tabular-nums`).
  - *Tidak ada pill `AI Agents` maupun `Recommendations` di Topbar.*
- **Sisi Kanan:**
  - Tombol `ThemeToggle` (bulat glass `44×44px`, ikon `Sun` / `Moon` `20px`).
  - `ProfileDropdown`: avatar bulat `36×36px` (`MF-AVATAR-USER` + fallback inisial) + Nama & label akun + `ChevronDown` (`16px`) → membuka menu Profil & Logout.
  - Tombol Notifikasi & Pengaturan (bulat glass `44×44px`).

### 6. `Sidebar` — Floating Icon Rail & Mobile Dock (`src/components/layout/SidebarRail.tsx`)
- **Desktop (`>= 1024px`):** Kolom kiri melayang (`w-[88px]`) berisi tombol bulat `44×44px` berjarak `gap-3`, masing-masing dibungkus `Tooltip` nama menu di kanan:
  - **Slot MVP Aktif:** `Dashboard` (`LayoutDashboard`), `Transaksi` (`ArrowLeftRight`), `Arus Kas` (`TrendingUp`), `Dompet` (`Wallet`), `Pengeluaran & Kategori` (`ReceiptText`), `Laporan` (`FileSpreadsheet` — memicu Modal Akrilik).
  - **Slot Terpesan Pasca-MVP (dipindah dari Topbar):** Pemisah tipis `w-6 h-px bg-[var(--border-subtle)]`, lalu ikon `AI Assistant` (`Sparkles`) & `Recommendations` (`Lightbulb`) dalam state `disabled` dengan tooltip *"Segera hadir (Pasca-MVP)"*.
  - **Active State:** `bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[var(--shadow-primary-glow)]`.
- **Mobile (`< 1024px`):** Berubah menjadi **Floating Bottom Pill Dock** (`fixed bottom-4 inset-x-4 z-40 h-16 rounded-full surface-acrylic flex items-center justify-around px-3`).

### 7. `Tabs` / Segmented Control (`src/components/ui/tabs.tsx`)
- Container: `inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-subtle)]`.
- Trigger aktif: `rounded-full bg-[var(--surface-card)] text-[var(--foreground)] shadow-sm font-medium` (transisi geser halus via `Motion layoutId`).

### 8. `Card` (`src/components/ui/card.tsx`)
Empat varian resmi sesuai DNA Screenshot 1–4:
- **`default` (Bento Card):** `rounded-[var(--radius-card)] bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 sm:p-6 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-shadow`.
- **`hero` (Hero Teal KPI Card):** `rounded-[var(--radius-card)] p-5 sm:p-6 text-white relative overflow-hidden` menggunakan `background: var(--hero-card-bg)` + lapisan pola *subtle dot-grid* (`opacity-15`).
- **`wash` (Card dengan Header Wash — `MF-WASH-01`):** Sama dengan `default`, ditambah layer gambar latar atas `<img src="/images/card-header-wash.webp" alt="" aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-28 w-full object-cover opacity-80 dark:opacity-20" />` dengan fallback CSS `radial-gradient` jika file gagal dimuat.
- **`acrylic` (Kartu Kaca Buram — `glass.jpg`):** `rounded-[var(--radius-card)] surface-acrylic p-5 sm:p-6`.

### 9. `Modal` / Dialog Akrilik (`src/components/ui/dialog.tsx`)
Mengikuti **Screenshot 4 + `glass.jpg` (Revisi Transparansi -8%)**:
- **Backdrop:** `fixed inset-0 z-50 bg-[var(--acrylic-backdrop)] backdrop-blur-md`.
- **Panel Modal:** `rounded-[var(--radius-modal)] surface-acrylic p-6 sm:p-7 w-full max-w-lg text-[var(--foreground)]`.
- **Selectable Option List (seperti daftar `Reports` di Screenshot 4):**
  - Setiap opsi berbentuk kartu `rounded-[var(--radius-inner)] bg-[var(--surface-card)]/70 border border-[var(--border-subtle)] p-4 flex items-center gap-3.5 transition-colors hover:bg-[var(--surface-card)]/90`.
  - Opsi terpilih (`active`): `border-[var(--primary)] bg-[var(--primary-soft)]`.
- **Footer Modal:** Rata kanan, tombol `ghost` (`Batal`) + tombol `primary` (`Download CSV` / `Simpan`).

### 10. `Toast` (`src/components/ui/sonner.tsx`)
- Menggunakan `sonner` dengan gaya `rounded-[var(--radius-inner)] surface-acrylic text-[var(--foreground)]`, ikon status `16px` (`CheckCircle2` hijau `--income`, `XCircle` merah `--expense`, `AlertTriangle` kuning `--warning`), durasi otomatis `4000ms` dengan tombol tutup.

### 11. `EmptyState` (`src/components/shared/EmptyState.tsx`)
Terhubung langsung ke **Asset Manifest (`MF-EMPTY-01`)**:
- Menampilkan ilustrasi `<Image src="/images/empty-state-finance.webp" width={180} height={135} alt="Belum ada data keuangan" className="rounded-2xl object-contain dark:ring-1 dark:ring-white/10" />` dengan `onError` otomatis beralih ke **Fallback UI** (lingkaran `size-16 rounded-full surface-acrylic` + ikon `Wallet` `32px`).
- Dilengkapi judul singkat (`16px font-medium`), deskripsi 1 kalimat (`13px text-[var(--muted-foreground)]`), dan 1 tombol CTA `primary` (mis. `+ Tambah Dompet Pertama` / `+ Catat Transaksi`).

---

# TAHAP 4: Page Patterns (Organisms & Templates)

Tahap ini merakit seluruh **Design Tokens (Tahap 2)**, **Atoms & Molecules (Tahap 3)**, **4 Aset Visual (`.webp`)**, dan **24 Ikon Kustom (`.svg`)** menjadi pola halaman utuh yang siap diimplementasikan oleh Frontend & Backend sesuai `docs/PRD.md` dan `docs/openapi.yaml`.

---

## 4.1 App Shell Template (`src/app/(dashboard)/layout.tsx`)

Berlaku konsisten untuk seluruh halaman privat (`/dashboard`, `/transactions`, `/cashflow`, `/wallets`, `/expenses`, `/categories`):
- **Latar Halaman:** `min-h-screen bg-[var(--bg-canvas)]` dengan lapisan *ambient gradient* `--bg-canvas-wash` di bagian atas (`~640px`, non-putih lembut di Light Mode & *Deep Forest Slate* di Dark Mode).
- **Topbar (`h-20 px-4 lg:px-8`):**
  - **Kiri:** Logo MyFinancial + **1 wide pill `Expenses`** menempel tepat di samping logo (`min-w-[200px] sm:min-w-[260px]`, ikon kustom `expenses`, menampilkan total pengeluaran bulan berjalan dengan `tabular-nums`, klik menuju `/expenses` atau filter pengeluaran). *Tanpa pill `AI Agents` & `Recommendations`.*
  - **Kanan:** `ThemeToggle` (`sun`/`moon`), `ProfileDropdown` (`MF-AVATAR-USER` + nama + menu Profil/`logout`), tombol `notification`, tombol `settings`.
- **Navigasi:**
  - **Desktop (`>= 1024px`):** Floating Icon Rail kiri (`w-[88px]`) berisi 6 ikon kustom aktif (`dashboard`, `transactions`, `cashflow`, `wallets`, `expenses`, `reports`) + garis pemisah tipis + 2 slot terpesan pasca-MVP (`ai-assistant`, `recommendations`, state `disabled` + tooltip *"Segera hadir"*).
  - **Mobile (`< 1024px`):** **Floating Bottom Pill Dock** (`.surface-acrylic`, `rounded-full`) berisi 4 menu inti + tombol cepat `+` (`add-plus`).
- **Page Header Pattern (di atas grid konten):**
  - Kiri: Breadcrumb mikro + Judul Halaman (`h1`, `32px–40px`, `Outfit`).
  - Kanan: Tombol `glass` Pemilih Bulan/Periode (ikon kustom `calendar`) + tombol CTA `primary` **`+ Catat Transaksi`** (ikon kustom `add-plus`).

---

## 4.2 Dashboard Utama (`/dashboard` — Adaptasi Screenshot 1)

Ritme *whitespace* longgar (`gap-4`, padding kartu `p-5 sm:p-6`, maksimal lebar konten `max-w-[1440px] mx-auto`):

1. **Row 1 — 12 Kolom Bento (`grid-cols-1 xl:grid-cols-12 gap-4`):**
   - **Kiri (`xl:col-span-6`) — Kartu `Cash Flow` (`Card variant="default"`):**
     - **Mengadopsi gaya grafik `Today's Financial Health` (SS 1) + fleksibilitas Recharts `ComposedChart`:** dapat memadukan 4 pita kolom vertikal pastel (`--chart-band-*`) atau *bar chart lembut* + *area chart gradient lembut* + garis tren terhubung dengan node & tooltip gelap (`--tooltip-bg`) dalam satu kartu, dengan tetap memprioritaskan keterbacaan angka dan legenda bagi pengguna.
     - Header kartu: judul `Cash Flow` + tombol ikon `calendar` & expand.
   - **Kanan (`xl:col-span-6`, `grid-cols-1 sm:grid-cols-2 gap-4`) — 4 Kartu KPI:**
     1. **Total Saldo (`Card variant="hero"`):** Gradasi `--hero-card-bg` + pola *subtle dot-grid*, nominal total seluruh dompet (`tabular-nums`), badge delta positif, sparkline putih bercahaya.
     2. **Pemasukan Bulan Ini (`Card variant="default"`):** Nominal + badge `income` + mini sparkline halus.
     3. **Arus Kas Bersih (`Card variant="default"`):** Selisih `Pemasukan - Pengeluaran` + badge persentase rasio tabungan + zig-zag sparkline teal.
     4. **Pengeluaran Bulan Ini (`Card variant="default"`):** Nominal + badge `expense` + area sparkline coral (`--expense-accent`).

2. **Row 2 — 3 Kolom Seimbang (`grid-cols-1 lg:grid-cols-3 gap-4`):**
   - **Kolom 1 — Ringkasan Dompet (`Card variant="wash"` — `MF-WASH-01`):**
     - Menggunakan `/images/card-header-wash.webp` tipis di tepi atas, berisi baris-baris rounded (`--surface-subtle`) tiap dompet (ikon kustom `wallets`/`wallet-bank`/`wallet-ewallet`, nama dompet, tipe, saldo `tabular-nums`). Jika kosong → `EmptyState`.
   - **Kolom 2 — Distribusi Kategori (`Card variant="default"`):**
     - Visual proporsi pengeluaran per kategori (Donut/Bar Recharts/Tremor) + 3 kategori teratas berikon kustom (`cat-*`).
   - **Kolom 3 — Transaksi Terbaru (`Card variant="default"` — pola *Upcoming Payments* SS 1):**
     - Header dengan tautan *"Lihat Semua"* (`/transactions`), menampilkan 5 transaksi terbaru (ikon tile kategori `cat-*`, deskripsi, nominal `+/- Rp` `tabular-nums`, tanggal) dengan *soft fade* di bagian bawah.

---

## 4.3 Halaman Arus Kas (`/cashflow` — SS 2) & Pengeluaran (`/expenses` — SS 3)

Keduanya memakai **App Shell yang sama** (topbar wide pill `Expenses` + floating sidebar) dan mengonsumsi data dari `GET /api/v1/dashboard/summary` & `GET /api/v1/transactions`:
- **Arus Kas (`/cashflow` — Adaptasi Screenshot 2):**
  - **Row 1:** 4 KPI Cards sejajar (`1 Hero Teal` Saldo Saat Ini + `3 White`: Pemasukan, Pengeluaran, Arus Kas Bersih).
  - **Row 2 (`xl:col-span-8` + `xl:col-span-4`):** Kiri **Cash Flow Tracker** (stem/lollipop chart per bulan dengan pill bulan aktif hitam & tooltip gelap + persentase perubahan besar di kiri); Kanan **Ringkasan Dompet & Tren** (`Card variant="wash"`).
  - **Row 3 (`col-span-12`):** Panel perbandingan/ringkasan arus kas bulanan interaktif.
- **Pengeluaran & Kategori (`/expenses` — Adaptasi Screenshot 3):**
  - **Row 1:** 4 KPI Cards sejajar (`1 Hero Teal` Total Pengeluaran + `3 White`: Penghematan/Sisa Arus Kas, Kategori Terbesar, Jumlah Transaksi).
  - **Row 2 (`xl:col-span-8` + `xl:col-span-4`):** Kiri **Expenses By Category** (bar chart arsiran diagonal teal + bar aktif solid gelap + tooltip gelap); Kanan **Daftar Kategori Teratas** (`Card variant="default"` dengan baris rounded).
  - **Row 3 (`xl:col-span-4` + `xl:col-span-8`):** Kiri **Porsi per Kategori** (progress bar arsiran diagonal + persentase `tabular-nums`); Kanan **Tren Pengeluaran** (ringkasan kiri + line chart bersih kanan).

---

## 4.4 Halaman Transaksi (`/transactions`) — Tabel Responsif, Filter & Pencarian

1. **Organism Filter Bar (`Card variant="default"` ringkas, `p-4`):**
   - Baris responsif (`flex flex-wrap items-center gap-3`):
     - Input pencarian deskripsi transaksi.
     - `Tabs` Segmented Control: `Semua` | `Pemasukan` | `Pengeluaran`.
     - `Select` Dompet & `Select` Kategori.
     - Pemilih Rentang Tanggal (ikon kustom `calendar`).
     - Tombol reset filter (muncul hanya saat ada filter aktif).
2. **Organism Tabel Transaksi (`Card variant="default"`):**
   - **Desktop (`>= 768px`):** Tabel `shadcn/ui` dengan header `--surface-subtle` (`rounded-xl`), tinggi baris `52px`, hover `--surface-hover`. Kolom: `Tanggal` | `Kategori` (ikon kustom `cat-*` + badge) | `Dompet` (ikon `wallet-*`) | `Catatan` | `Nominal` (`tabular-nums`, kanan, `--income` / `--expense`) | `Aksi` (Edit / Hapus).
   - **Mobile (`< 768px`):** Otomatis beralih menjadi **Stacked Card List** (ikon + judul + tanggal di kiri; nominal + menu aksi di kanan) agar tidak terjadi *horizontal scroll* yang memotong angka.
   - **Paginasi:** Footer tabel dengan info halaman (`1–20 dari 84`) dan tombol `Sebelumnya` / `Berikutnya` (`glass`).
   - **States Wajib:** `Loading` (`Skeleton` 5 baris), `Empty` (`EmptyState` terhubung `/images/empty-state-finance.webp` + tombol `+ Catat Transaksi`), `Error` (kartu pesan ramah + tombol *Coba Lagi*).

---

## 4.5 Form Tervalidasi & Modal Akrilik (Adaptasi Screenshot 4 + `glass.jpg`)

Seluruh modal memakai panel **`.surface-acrylic`** (transparansi revisi `-8%`, blur `26px`) di atas backdrop gelap lembut yang di-blur (`backdrop-blur-md`):

1. **Modal Catat / Edit Transaksi (React Hook Form + Zod):**
   - **Field berurutan:**
     1. Segmented Tipe (`EXPENSE` / `INCOME`) — otomatis menyaring daftar kategori yang cocok.
     2. `CurrencyInput` Nominal (`Rp`, `tabular-nums`, divalidasi Zod `> 0`, dikirim ke API sebagai string desimal `"150000.00"`).
     3. `Select` Dompet & `Select` Kategori (menampilkan ikon kustom `wallet-*` / `cat-*`).
     4. Input Tanggal (`calendar`, default hari ini).
     5. Input Deskripsi / Catatan (opsional, maks 200 karakter).
   - **Feedback:** Error validasi tampil tepat di bawah field (`--expense`); saat submit tombol berubah ke state `loading` (*"Menyimpan..."*); saat sukses modal menutup, data dashboard ter-refresh, dan `Toast` akrilik muncul.
2. **Modal Dompet & Kategori:** Pola form akrilik yang sama (Nama, Tipe `CASH`/`BANK`/`EWALLET`, Saldo Awal `CurrencyInput`, Pilihan Ikon Kustom).
3. **Modal Reports (Adaptasi Screenshot 4):**
   - Daftar 3–4 kartu opsi bertumpuk (*Ringkasan Keuangan*, *Riwayat Transaksi*, *Pengeluaran per Kategori*) dengan highlight border `--primary` saat dipilih, tombol `Batal` (`ghost`) + tombol aksi `primary` (ikon kustom `download`). *(Catatan: fitur ekspor file CSV penuh dijadwalkan pasca-MVP sesuai `docs/PRD.md`; di MVP menampilkan ringkasan siap cetak / pratinjau laporan).*

---

## 4.6 Landing Page (`/`) — Prioritas 3D Ringan & Halaman Autentikasi

### A. Landing Page (`/`)
- **Navbar Melayang:** Logo MyFinancial + tombol `Masuk` (`glass`) + tombol `Mulai Gratis` (`primary`).
- **Hero Section (`grid-cols-1 lg:grid-cols-12 items-center gap-8`):**
  - **Kiri (`lg:col-span-6`):** Badge kecil (*"Keuangan Pribadi Modern"*), Headline `Outfit` (`40px–56px`, `tracking-[-0.025em]`), subheadline 2 kalimat, 2 tombol CTA (`Mulai Gratis` + `Lihat Demo Dashboard`), dan 3 poin singkat (*Akurasi Decimal*, *Multi-Dompet*, *Dark Mode*).
  - **Kanan (`lg:col-span-6`) — Stage 3D Ringan (`src/components/landing/HeroScene3D.tsx`):**
    - Dibangun dengan **Three.js (`@react-three/fiber` + `@react-three/drei`)** secara prosedural ringan (kartu Bento *frosted acrylic glass* + prisma kaca melayang mengikuti paralaks kursor), dimuat via `next/dynamic(..., { ssr: false })`, `dpr={[1, 1.5]}`.
    - **Otomatis Fallback Statis:** Jika WebGL tidak didukung, perangkat lemah, atau `prefers-reduced-motion` aktif, otomatis menampilkan `/images/hero-3d-fallback-light.webp` (Light) atau `/images/hero-3d-fallback-dark.webp` (Dark) dengan `priority` dan tanpa *layout shift*.
- **Highlight 3 Fitur Inti MVP:** 3 kartu Bento (`.surface-acrylic` / `Card default`) memakai ikon kustom (`wallets`, `cashflow`, `reports`) + CTA penutup.
- **Aturan Keras:** Pustaka Three.js / WebGL **dilarang keras** diimpor di luar rute `/`.

### B. Halaman Autentikasi (`/login` & `/register`)
- Layout terpusat di atas `--bg-canvas-wash`, dibungkus kartu **`.surface-acrylic`** (`max-w-md w-full p-7 rounded-[var(--radius-modal)]`), dilengkapi `ThemeToggle` di sudut kanan atas.
- Form React Hook Form + Zod (Email, Password, dan Nama untuk `/register`), error kredensial tampil seragam (`--expense-bg`), tombol submit ber-state `loading`.

---

## 4.7 Checklist Kualitas UI Final (Wajib Lolos Sebelum Merge PR)

- [ ] **Responsif:** Bebas *overflow* horizontal pada viewport `375px` (mobile), `768px` (tablet), `1024px`, dan `1280px` (desktop).
- [ ] **Dual Theme & Akrilik:** Light Mode (canvas non-putih lembut), Dark Mode (*Deep Forest Slate*), dan Modal Akrilik (`.surface-acrylic`, transparansi `-8%`) semuanya lolos kontras minimal WCAG AA (`>= 4.5:1`).
- [ ] **Aset Kustom Terpasang:** 4 aset `.webp` (`public/images/`) dan 24 ikon kustom `.svg` (`public/icons/` dengan `currentColor`) terpasang lengkap beserta *fallback* UI-nya.
- [ ] **Kustomisasi Pengguna Terpenuhi:** Topbar hanya menampilkan wide pill `Expenses` menempel di samping logo; `AI Assistant` & `Recommendations` di slot sidebar; grafik `Cash Flow` Dashboard memakai gaya `Today's Financial Health`.
- [ ] **Presisi Finansial:** Seluruh nominal Rupiah memakai format `id-ID` (`Rp ...`) dan kelas `tabular-nums`.
- [ ] **Isolasi 3D:** Zero import Three.js / `@react-three/fiber` / Spline di seluruh rute `(dashboard)`.
