## Ringkasan Perubahan
Jelaskan secara singkat apa yang diubah dan mengapa perubahan ini diperlukan.

## Jenis Perubahan
- [ ] `feat`: Fitur baru
- [ ] `fix`: Perbaikan bug / keamanan
- [ ] `test`: Penambahan atau pembaruan unit / integrasi test
- [ ] `refactor`: Perapihan kode tanpa mengubah perilaku
- [ ] `docs`: Pembaruan dokumentasi
- [ ] `chore`: Konfigurasi, CI, atau pemeliharaan repositori

## Checklist Verifikasi
- [ ] `npm run typecheck` lolos tanpa error
- [ ] `npm run lint` lolos tanpa error
- [ ] `npm run test` seluruh unit test lolos
- [ ] `npm run build` lolos (wajib jika menyentuh kode aplikasi atau konfigurasi)

## Keamanan & Privasi
- [ ] Tidak ada file `.env`, rahasia/kredensial, atau folder `.security/` yang ikut ter-commit
- [ ] Query data privat tetap memfilter `userId` dari sesi server (anti-IDOR)
- [ ] Perubahan UI/UX (jika ada) sudah disetujui sebelum dieksekusi

## Catatan untuk Reviewer
Sebutkan file atau baris penting yang perlu dicek saat review PR ini.
