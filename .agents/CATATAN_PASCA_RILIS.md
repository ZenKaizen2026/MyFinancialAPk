# Catatan Pasca-Rilis (Diingatkan Setelah Proyek v1.0 Jadi)

File ini adalah pengingat untuk Koordinator/Agent agar mengusulkan **Fase Pasca-Rilis (Hardening & Update Versi)** kepada manusia begitu proyek v1.0 selesai (setelah Fase 7 / Gate 2).

## Poin yang Harus Diingatkan & Ditawarkan ke Manusia

1. **Design Polish (UI/UX):**
   - Evaluasi konsistensi visual, aksesibilitas, dan pengalaman pengguna.
   - Bila diperlukan, gunakan `ui-ux-pro-max-skill` (`search.py`) dari `D:\AI-library` untuk menyusun design system yang lebih matang.

2. **Security & Audit Lanjutan (Fresh-Context):**
   - Jalankan audit keamanan dengan subagent ber-konteks bersih (*fresh-context*) yang terpisah dari riwayat coding.
   - Cek celah spesifik OWASP: **IDOR / Broken Access Control**, **Mass Assignment**, **XSS**, **CSRF**, dan validasi payload.
   - Pastikan **Anti Test-Cheating**: tidak ada assertion yang dilonggarkan atau logika bisnis yang di-mock hanya demi tes hijau.

3. **Siklus Update Versi Berkelanjutan (v1.1, v1.2, dst.):**
   - Tawarkan alur pemeliharaan berulang: *Triage masukan/bug/analisa penggunaan → Update `PRD.md` & `openapi.yaml` → Implementasi + Tes → Audit QA → Rilis versi baru*.
   - Cek *drift* (kesesuaian antara kode nyata dengan `ARCHITECTURE.md` dan `openapi.yaml`).
