# QA Automation Management

Tool untuk mengelola test case dan automation, dengan bantuan AI untuk menyusun draft test dan kode Playwright. Dokumen ini menjadi panduan kerja bersama agar implementasi konsisten lintas sesi dan kontributor.

## Status

Implementasi awal frontend dashboard dan backend sedang berjalan. `apps/api` (NestJS) menyediakan endpoint health, CRUD environment, dan CRUD test suite, dan `packages/database` berisi schema Prisma untuk PostgreSQL. `packages/shared` berisi kontrak job/result Playwright dan test suite. `workers/playwright` berisi runner Playwright dengan mode queue BullMQ, upload artefak ke S3/MinIO, dan penyimpanan hasil ke PostgreSQL.

## Perintah

```bash
bun install
docker compose up -d postgres redis minio   # PostgreSQL + Redis + MinIO lokal
bun run dev                     # web (Vite)
bun run dev:api                 # API (NestJS)
bun run db:generate
```

Dokumentasi API (Scalar) tersedia di `http://localhost:3000/api/docs` dengan spesifikasi OpenAPI di `/api/openapi.json`.

Salin `.env.example` menjadi `.env` di `apps/api` dan `packages/database`, lalu isi `SECRETS_ENCRYPTION_KEY` dengan 32 byte acak dalam base64. Untuk Docker Compose, salin `.env.example` root menjadi `.env` agar kredensial PostgreSQL/MinIO dapat diganti.

MinIO: API S3 di `http://127.0.0.1:9000`, console di `http://127.0.0.1:9001`, bucket default `qa-artifacts`. Image lokal memakai Bitnami Legacy karena registry MinIO resmi sudah tidak menerima pull tanpa kredensial; versi yang dipakai masih menyertakan Console dan bucket dibuat otomatis saat container mulai.

Menjalankan worker dengan file job:

```bash
cd workers/playwright
bun run start /path/to/job.json   # one-shot
bun run start --queue            # konsumen queue BullMQ
```

## Arah Produk

- Mengelola workspace, proyek, test case, test suite, automation mapping, dan hasil run.
- Membantu QA membuat draft test case dan kode Playwright dengan AI.
- Hasil AI selalu berupa draft yang harus ditinjau manusia.
- Menampilkan cakupan automation dan ringkasan hasil pengujian.

## Stack yang Dipilih

Pilihan berikut adalah arah arsitektur. Implementasikan komponen saat fiturnya dibutuhkan, bukan sekaligus.

| Layer | Pilihan | Catatan |
|---|---|---|
| Frontend | React + TypeScript + Vite + React Router | UI terpisah dari backend; URL berbasis path (`BrowserRouter`) dan mendukung workflow desain Stitch. Hosting produksi perlu fallback route aplikasi ke `index.html`. |
| UI | Tailwind CSS + shadcn/ui | Gunakan komponen yang diperlukan, bukan mengimpor semuanya. |
| State & data | TanStack Query | Tambahkan Zustand hanya jika state UI lintas komponen memang kompleks. |
| Layout resizable | `react-resizable-panels` | Saat UI membutuhkan panel yang dapat diubah ukurannya. |
| Editor kode | Monaco Editor | Saat fitur preview/edit kode automation dibangun. |
| Chart | Recharts | Pilihan sederhana untuk dashboard MVP. |
| Backend API | NestJS + TypeScript | Menjaga bahasa backend dan worker Playwright tetap sama. |
| Database | PostgreSQL + Prisma | Relasional cocok untuk test case, suite, run, dan hasil. |
| Browser automation | Playwright + Chromium di worker terpisah | Jangan menjalankan Chromium di proses API. |
| Queue | BullMQ + Redis | Tambahkan saat eksekusi asinkron, retry, atau paralelisme dibutuhkan. |
| Realtime | WebSocket bawaan NestJS | Untuk status/log live; pertimbangkan Socket.IO hanya bila fiturnya diperlukan. |
| Storage artefak | S3-compatible; MinIO untuk lokal bila perlu | Simpan screenshot/video/trace di object storage, bukan sebagai blob database. |
| Auth | Belum diputuskan | Pilih setelah kebutuhan deployment, SSO, dan tenancy jelas. |
| Deploy | Docker Compose | Kubernetes hanya bila skala dan operasional membenarkannya. |

Versi dependency harus mengikuti lockfile. Jangan mengganti pilihan stack atau menambah dependency besar tanpa kebutuhan konkret dan pembaruan dokumentasi.

## Struktur Target

```text
.
├── AGENTS.md
├── README.md
├── plan.md
├── package.json
├── pnpm-workspace.yaml
├── apps/
│   ├── web/                       # React + Vite frontend
│   │   └── src/
│   │       ├── features/          # Modul fitur: projects, test-cases, suites, runs
│   │       ├── components/        # Komponen UI lintas fitur
│   │       └── lib/               # Konfigurasi dan helper dasar
│   └── api/                       # NestJS backend API
│       └── src/
│           ├── modules/           # Modul domain API
│           └── main.ts
├── workers/
│   └── playwright/
│       └── src/
│           ├── runner/            # Eksekusi test dan pengumpulan hasil
│           └── index.ts
├── packages/
│   ├── database/                  # Prisma schema, migrations, dan akses database
│   └── shared/                    # Tipe/validasi yang benar-benar dipakai bersama
└── tests/
    └── e2e/                       # E2E untuk produk QA ini sendiri
```

Buat folder dan package hanya ketika implementasinya diperlukan. Struktur ini panduan, bukan alasan untuk membuat placeholder atau abstraksi kosong.

## Aturan Coding

1. Baca file dan pola yang sudah ada sebelum mengubah kode. Pertahankan perubahan pengguna dan jangan melakukan perubahan tak terkait.
2. Pilih solusi terkecil yang memenuhi kebutuhan: native/stdlib terlebih dahulu, lalu dependency yang sudah terpasang. Hindari abstraksi, konfigurasi, dan dependency tanpa kebutuhan nyata.
3. TypeScript harus mempertahankan pemeriksaan tipe; hindari `any` kecuali ada alasan yang jelas dan dibatasi.
4. Validasi input pada batas kepercayaan, terutama request API, data impor, prompt AI, dan pesan yang diterima worker.
5. Tangani error dengan cara yang tidak menghilangkan atau merusak data. Jangan menampilkan secret, token, atau data sensitif pada log maupun respons.
6. Pisahkan tanggung jawab: web menangani UI/API, database package menangani akses data bersama, worker menangani eksekusi Playwright. Jangan menjalankan Chromium di proses web.
7. Jangan menjalankan kode test buatan/pasokan pengguna di lingkungan tanpa isolasi. Sebelum eksekusi, worker perlu batas waktu dan sumber daya serta pembatasan akses sesuai deployment.
8. Keluaran AI adalah draft. Jangan mengirim perubahan ke repository atau menjalankan kode hasil AI tanpa tindakan eksplisit dan persetujuan pengguna.
9. Jangan menambahkan fitur, integrasi eksternal, atau dependency di luar scope yang diminta. Perbarui README/plan jika keputusan arsitektur atau scope berubah.
10. Tambahkan satu pemeriksaan runnable sederhana untuk logika non-trivial. Untuk perubahan trivial, cukup jalankan pemeriksaan relevan yang sudah tersedia.

## Batas Modul

- `apps/web/src/app`: routing dan komposisi halaman/API; logika fitur tinggal di modul fitur terkait.
- `apps/web/src/features/<feature>`: logika dan UI spesifik fitur. Hindari modul satu file besar yang mencampur banyak domain.
- `packages/database`: schema, migration, dan operasi database yang dipakai lintas aplikasi; jangan duplikasi definisi model.
- `packages/shared`: hanya tipe atau validasi lintas package; jangan jadikan tempat penampungan kode yang tidak punya pemilik jelas.
- `workers/playwright`: menerima pekerjaan, memvalidasi konfigurasi, menjalankan browser, dan mengembalikan status serta artefak yang diizinkan.
- `tests/e2e`: menguji aplikasi ini. Pisahkan dari test automation proyek pengguna.

## Workflow Perubahan

1. Pahami permintaan dan file terkait; cek aturan repo tambahan seperti `AGENTS.md` pada direktori yang relevan.
2. Buat perubahan sekecil mungkin dan tetap konsisten dengan struktur serta batas modul.
3. Jalankan lint, typecheck, dan test yang tersedia dan relevan. Jangan mengklaim pemeriksaan yang belum dijalankan.
4. Tinjau diff untuk memastikan tidak ada perubahan tak terkait atau secret.
5. Ringkas file yang berubah dan hasil pemeriksaan; sebutkan keterbatasan yang belum diverifikasi.

## Keputusan yang Belum Dibuat

- Sistem autentikasi dan model role/permission.
- Hosting/deployment serta strategi isolasi worker/container.
- Provider AI, kebijakan retensi data, dan batas penggunaan.
- Integrasi GitHub/GitLab atau issue tracker.
- Apakah hasil eksekusi MVP dicatat manual/impor atau langsung dijalankan worker.

Jangan menganggap keputusan tersebut sudah ditetapkan. Ajukan pilihan berdasarkan kebutuhan saat implementasi sampai keputusan dicatat di dokumen ini.
