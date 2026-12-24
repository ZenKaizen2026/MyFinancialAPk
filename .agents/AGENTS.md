# AGENTS.md — Aturan Bersama Tim Agent

File ini dibaca oleh SEMUA agent sebelum bekerja. Jika ada konflik antara file ini dan instruksi agent, file ini yang menang. Jika ada konflik dengan permintaan manusia, tanyakan lewat Koordinator.

## 1. Proyek
- Nama dan tujuan proyek: diisi Koordinator pada Fase 0 (lihat `docs/PRD.md`).
- Manusia (Decision Maker) memegang keputusan akhir pada Gate 1 dan Gate 2.

## 2. Stack tetap (jangan diganti tanpa persetujuan manusia)
| Lapisan | Teknologi |
|---|---|
| Bahasa | TypeScript (mode `strict`) di semua lapisan |
| Frontend | React + Vite |
| Backend | Node.js + Fastify (REST API) |
| Database | PostgreSQL + Prisma (ORM, migrasi) |
| Validasi | Zod |
| Tes | Vitest (unit/integrasi), Playwright (e2e) |
| Infrastruktur | Docker Compose (lokal), GitHub Actions (CI) |

## 3. Pola kerja: Supervisor
- **Koordinator** adalah satu-satunya agent yang berbicara dengan manusia.
- Agent lain (Arsitek, Backend, Frontend, QA) hanya menerima tugas dari Koordinator dan melapor kembali ke Koordinator.
- Agent worker TIDAK boleh menugaskan agent lain secara langsung.
- Komunikasi antar agent terjadi lewat FILE (lihat bagian 5), bukan lewat ingatan percakapan.

## 4. Struktur repo
```
/
├── AGENTS.md
├── STATUS.md              # papan status tugas (sumber kebenaran progres)
├── docker-compose.yml
├── docs/
│   ├── PRD.md             # kebutuhan produk (Koordinator)
│   ├── ARCHITECTURE.md    # desain sistem, ERD, keputusan teknis (Arsitek)
│   ├── openapi.yaml       # KONTRAK API (Arsitek)
│   └── QA_REPORT.md       # hasil audit (QA)
├── backend/
└── frontend/
```

## 5. Komunikasi lewat file
`STATUS.md` memuat tabel tugas. Setiap agent wajib memperbarui barisnya sendiri saat mulai dan selesai.

Status yang valid: `TODO` · `DOING` · `DONE` · `BLOCKED` · `REVIEW`

Jika `BLOCKED`, tulis alasan singkat di kolom catatan dan berhenti. Jangan menebak.

## 6. Fase dan gerbang
| Fase | Penanggung jawab | Keluaran | Selesai jika |
|---|---|---|---|
| 0 Requirement | Koordinator | `docs/PRD.md` | Fitur inti, user story, dan scope "tidak dikerjakan" tertulis |
| 1 Desain | Arsitek | `ARCHITECTURE.md`, `openapi.yaml` | ERD, semua endpoint, struktur folder ada |
| **Gate 1** | **Manusia** | Persetujuan tertulis | Manusia menyetujui rencana. TIDAK ADA KODE sebelum ini. |
| 2 Setup | Koordinator | Repo, Docker, CI dasar | `docker compose up` menjalankan database |
| 3 Implementasi | Backend + Frontend (paralel) | Kode di branch masing-masing | Sesuai kontrak API, tes unit lolos |
| 4 Integrasi | Frontend + Backend | Mock diganti API asli | Alur utama berjalan end-to-end |
| 5 QA | QA & Reviewer | `docs/QA_REPORT.md` | Verdict LOLOS |
| 6 Review | QA & Reviewer | Pull Request + ringkasan | Tidak ada temuan tinggi/sedang yang terbuka |
| **Gate 2** | **Manusia** | Persetujuan merge | Manusia membaca ringkasan dan setuju |
| 7 Deploy + Docs | Koordinator | `README.md`, panduan menjalankan | Orang lain bisa menjalankan proyek dari README |

## 7. Aturan Git
- Satu branch per agent: `feat/backend`, `feat/frontend`, `chore/qa`.
- Dilarang commit langsung ke `main`.
- Format commit: `feat: ...`, `fix: ...`, `test: ...`, `docs: ...`, `chore: ...`.
- Commit kecil dan sering. Satu commit = satu perubahan yang bisa dijelaskan.
- Penggabungan branch dilakukan Koordinator, bukan worker.

## 8. Kontrak API adalah sumber kebenaran
- `docs/openapi.yaml` hanya diubah oleh Arsitek.
- Backend dan Frontend dilarang mengubah endpoint, nama field, atau tipe data sendiri.
- Jika kontrak perlu diubah: tulis `BLOCKED` di `STATUS.md`, jelaskan alasannya, tunggu Koordinator.

## 9. Keamanan (wajib)
- JANGAN menulis rahasia (API key, password, token) di kode atau commit. Pakai `.env` dan sediakan `.env.example`.
- Password harus di-hash (argon2 atau bcrypt). Jangan simpan password polos.
- Validasi semua input dari luar dengan Zod.
- JANGAN menjalankan perintah destruktif (hapus database, `rm -rf`, `git push --force`, `DROP TABLE` di luar migrasi) tanpa persetujuan manusia lewat Koordinator.
- Minta persetujuan sebelum memasang paket baru yang besar atau tidak umum.

## 10. Kualitas kode
- TypeScript `strict`, tanpa `any` kecuali ada komentar alasannya.
- Setiap fitur punya minimal satu tes.
- Jalankan lint, typecheck, dan tes sebelum menandai tugas `DONE`.
- Pesan error API memakai format seragam: `{ "error": { "code": "...", "message": "..." } }`.

## 11. Batas dan pengaman
- Ruang lingkup kecil: 2 sampai 3 fitur inti saja per proyek. Hal di luar itu masuk daftar "nanti".
- Putaran perbaikan setelah QA: maksimal 3. Jika belum lolos, Koordinator berhenti dan melapor ke manusia.
- Agent tidak boleh bekerja di luar fase yang sedang berjalan.
- Jika instruksi ambigu, bertanyalah (maksimal 3 pertanyaan sekaligus). Jangan berasumsi diam-diam.

## 12. Gaya laporan ke manusia
- Bahasa Indonesia, ringkas, tanpa basa-basi.
- Selalu sebut: apa yang selesai, apa yang bermasalah, apa yang perlu keputusan manusia.
- Istilah teknis boleh bahasa Inggris, tapi beri penjelasan satu kalimat jika istilahnya baru bagi pemula.
