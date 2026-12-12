# Instruksi AI untuk Proyek QA Automation Management

Instruksi ini berlaku untuk seluruh proyek. Jika ada `AGENTS.md` yang lebih dekat dengan file yang dikerjakan, ikuti juga instruksi lokal tersebut. Instruksi eksplisit terbaru dari pengguna tetap menjadi acuan.

## Konteks Proyek

- Produk: tool QA untuk mengelola test case dan automation, dengan bantuan AI untuk menghasilkan draft test case dan kode Playwright.
- Tahap saat ini: slicing frontend MVP dari contoh HTML di `MVP/`. Backend API, database, dan worker belum diimplementasikan.
- Stack yang dipilih: React + TypeScript + Vite (frontend), NestJS + TypeScript (API), PostgreSQL + Prisma, dan Playwright/Chromium di worker terpisah.
- UI: Tailwind CSS + shadcn/ui. Data fetching: TanStack Query; Zustand hanya jika state UI kompleks. Recharts untuk chart MVP.
- Target arsitektur: frontend, API, dan worker terpisah. Redis/BullMQ, realtime, Monaco Editor, serta object storage ditambahkan saat fitur terkait dibutuhkan.
- Auth belum diputuskan. Docker Compose adalah target awal; jangan memperkenalkan Kubernetes tanpa kebutuhan yang terbukti.
- Baca `README.md` dan `plan.md` sebelum pekerjaan yang mengubah scope atau arsitektur.

## Cara Bekerja

1. Periksa file dan perubahan yang sudah ada sebelum mengedit. Jangan menimpa atau membatalkan perubahan pengguna.
2. Kerjakan permintaan yang diminta saja. Pilih diff terkecil yang menyelesaikan kebutuhan.
3. Utamakan fitur native, standard library, atau dependency yang sudah tersedia. Jangan menambah dependency atau abstraksi untuk kemungkinan kebutuhan di masa depan.
4. Ikuti pola, format, dan konvensi yang sudah ada. Jangan membuat ulang struktur repo tanpa kebutuhan.
5. Jika keputusan produk atau arsitektur belum ditetapkan, jangan mengarangnya sebagai fakta. Ajukan pertanyaan bila pilihan itu menghalangi implementasi; jika tidak, catat asumsi secara singkat.
6. Jangan mengubah file yang tidak berkaitan. Jangan melakukan operasi destruktif atau menghapus data tanpa permintaan eksplisit.
7. Gunakan bahasa Indonesia untuk komunikasi dengan pengguna, kecuali pengguna meminta bahasa lain. Pertahankan bahasa file proyek yang sedang diedit.

## Aturan Implementasi

- Gunakan TypeScript dengan tipe yang jelas; hindari `any` dan type assertion yang tidak perlu.
- Validasi data di batas kepercayaan: API, input pengguna, impor, integrasi eksternal, serta pesan yang diterima worker.
- Tangani kegagalan secara aman dan informatif. Jangan menelan error yang dapat menyebabkan kehilangan data atau status yang menyesatkan.
- Lindungi rahasia: jangan menaruh API key di browser, source control, output, atau log. Gunakan mekanisme konfigurasi rahasia yang sesuai dengan lingkungan.
- Pisahkan tanggung jawab web/API, akses database, shared code, dan worker sesuai struktur di `README.md`.
- Jangan menjalankan Chromium atau test run panjang dalam proses request web.
- Perlakukan hasil AI dan kode test sebagai input tidak tepercaya. Hasil AI adalah draft yang harus dapat ditinjau dan disetujui manusia.
- Jangan mengeksekusi kode test dari pengguna tanpa isolasi worker yang sesuai, timeout, batas sumber daya, dan pembatasan akses yang diperlukan.
- Jangan mengirim perubahan ke repository atau menjalankan kode buatan AI tanpa tindakan eksplisit pengguna.
- Jaga akses data sesuai workspace/proyek; jangan membocorkan hasil atau artefak antar pengguna.
- Perhatikan aksesibilitas dan tampilan responsif saat mengubah UI.

## Verifikasi

- Periksa `package.json` dan dokumentasi repo untuk menemukan perintah pemeriksaan yang benar; jangan mengarang perintah.
- Jalankan pemeriksaan relevan yang tersedia, misalnya lint, typecheck, dan test yang terdampak.
- Untuk logika non-trivial, tinggalkan satu pemeriksaan runnable sederhana atau gunakan test yang sudah ada. Perubahan trivial tidak membutuhkan test baru.
- Laporkan dengan jujur pemeriksaan yang dijalankan, yang gagal, dan yang tidak dijalankan. Jangan menyatakan perubahan telah diverifikasi jika belum.
- Tinjau diff akhir untuk memastikan hanya perubahan yang diminta dan tidak ada secret.

## Dokumentasi dan Jawaban

- Perbarui `README.md` atau `plan.md` hanya jika keputusan stack, arsitektur, scope, atau workflow memang berubah.
- Beri ringkasan singkat tentang file yang diubah dan hasil verifikasi. Jangan mengulang isi file secara panjang.
