# Plan: AI-Powered QA Automation Management

## 1. Visi Produk
Membangun tools untuk mengelola aktivitas QA dan test automation dalam satu tempat. Pengguna dapat menyusun test case, menghubungkannya dengan automation, menjalankan serta memantau test, dan memakai AI untuk membantu membuat test case maupun kode Playwright.

## 2. Tujuan
- Mempermudah pengelolaan test case manual dan automated.
- Mengurangi waktu menulis dan memelihara automation test.
- Menghubungkan kebutuhan produk (requirement) dengan test case, kode, dan hasil eksekusi.
- Menyediakan AI sebagai asisten yang hasilnya tetap dapat ditinjau dan disetujui QA.

## 3. Target Pengguna
- QA engineer / tester.
- SDET dan software engineer yang membuat automation.
- QA lead atau engineering manager yang memantau cakupan dan hasil pengujian.

## 4. Ruang Lingkup MVP
1. **Workspace dan proyek** — membuat proyek, mengatur anggota, dan menyimpan konfigurasi dasar.
2. **Test case management** — membuat, mengedit, mengelompokkan, memberi tag, dan mencari test case; mendukung langkah, expected result, prioritas, serta status.
3. **Test suite** — mengelompokkan test case berdasarkan fitur, rencana pengujian, atau release.
4. **AI test authoring** — menghasilkan draft test case dari requirement atau deskripsi fitur; pengguna dapat mengedit dan menyetujui hasilnya.
5. **Playwright code generation** — menghasilkan draft test Playwright dari test case yang dipilih, dengan locator dan assertion yang jelas. Kode dapat ditinjau, disalin, atau diunduh.
6. **Automation mapping** — menghubungkan test case dengan file/kode automation dan menandai status automation, misalnya belum dibuat, aktif, atau perlu diperbaiki.
7. **Execution tracking** — mencatat hasil run (passed, failed, skipped), waktu, environment, serta tautan/log atau pesan error bila tersedia.
8. **Dashboard dasar** — menampilkan jumlah test case, cakupan automation, hasil run terakhir, dan tren pass/fail sederhana.

## 5. Batasan MVP
- Prioritaskan pengelolaan dan pembuatan draft kode; jangan menjalankan kode buatan AI langsung di server pada MVP.
- AI tidak boleh mengubah atau mengirim kode ke repository tanpa persetujuan pengguna.
- Integrasi CI/CD, sinkronisasi dua arah dengan issue tracker, dan eksekusi test terkelola ditunda sampai kebutuhan MVP tervalidasi.
- Koneksi ke model AI dibuat melalui backend; API key tidak disimpan di browser atau ditampilkan ke pengguna lain.

## 6. Alur Pengguna Utama
1. Pengguna membuat workspace dan proyek.
2. Pengguna memasukkan requirement atau membuat test case secara manual.
3. AI menyarankan test case; QA meninjau dan menyimpan yang relevan.
4. QA memilih test case lalu meminta draft kode Playwright.
5. QA meninjau, mengedit, dan menyalin atau mengunduh kode.
6. QA menautkan test case ke automation dan mencatat hasil eksekusinya.
7. Tim melihat status dan cakupan pengujian dari dashboard.

## 7. Rencana Tahapan
### Tahap 1 — Validasi kebutuhan
- Tentukan pengguna awal dan masalah utama yang ingin diselesaikan.
- Buat user journey dan definisi MVP.
- Tetapkan kebutuhan privasi data, model AI, serta format kode Playwright yang didukung.

### Tahap 2 — Fondasi produk
- Rancang struktur workspace, proyek, anggota, dan hak akses.
- Buat desain data untuk test case, suite, automation mapping, dan execution result.
- Tentukan stack dan arsitektur setelah kebutuhan deployment dan tim diketahui.

### Tahap 3 — Test management
- Implementasikan proyek, test case, suite, pencarian, dan dashboard dasar.
- Tambahkan validasi input, akses berbasis proyek, serta audit perubahan penting.

### Tahap 4 — Fitur AI
- Buat alur memasukkan requirement dan menghasilkan draft test case.
- Tambahkan pembuatan kode Playwright dari test case.
- Sediakan preview/edit, instruksi konteks, penanganan kegagalan AI, dan persetujuan pengguna.

### Tahap 5 — Tracking automation
- Hubungkan test case dengan lokasi kode automation.
- Sediakan pencatatan hasil run secara manual atau melalui format impor sederhana.
- Evaluasi integrasi CI setelah alur dasar digunakan.

### Tahap 6 — Uji coba dan iterasi
- Uji MVP dengan beberapa QA engineer.
- Ukur waktu pembuatan test, kegunaan hasil kode AI, dan kemudahan pemeliharaan.
- Prioritaskan perbaikan dari umpan balik sebelum menambah integrasi.

## 8. Arsitektur Eksekusi Playwright (Core)

Eksekusi test adalah inti produk. Browser tidak boleh berjalan di proses API atau web; eksekusi dilakukan worker terpisah yang menerima job dari queue dan mengembalikan status serta artefak.

### 8.1 Komponen
- **API (NestJS):** memvalidasi permintaan run, menyimpan metadata run, dan mengirim job ke queue.
- **Queue (BullMQ + Redis):** buffer, retry, dan pembatas konkurensi; payload job bertipe dan tervalidasi.
- **Worker Playwright:** proses terpisah dengan Chromium; menjalankan test, mengumpulkan hasil, dan mengunggah artefak.
- **Object storage (S3-compatible/MinIO):** screenshot, video, dan trace.
- **Database (PostgreSQL + Prisma):** status run, hasil per test, dan tautan artefak.

### 8.2 Struktur Folder Target

```text
apps/
├── web/                          # React + Vite
└── api/                          # NestJS
    └── src/modules/
        ├── health/
        └── test-runs/            # producer queue, status run
            ├── test-runs.controller.ts
            ├── test-runs.service.ts
            └── test-runs.queue.ts

packages/
├── database/                     # Prisma schema, migrations, akses data
└── shared/                       # kontrak API ↔ worker
    └── src/jobs/
        ├── playwright-job.ts     # payload job
        └── playwright-result.ts  # hasil run

workers/
└── playwright/
    ├── package.json
    ├── tsconfig.json
    ├── Dockerfile                # image Playwright + Chromium, non-root
    └── src/
        ├── index.ts              # entrypoint, koneksi queue, graceful shutdown
        ├── config.ts             # env tervalidasi, batas resource
        ├── jobs/
        │   ├── consumer.ts       # BullMQ worker, concurrency, retry
        │   └── schemas.ts        # validasi payload sebelum eksekusi
        ├── runner/
        │   ├── run-job.ts        # orkestrasi run + timeout global
        │   ├── executor.ts       # eksekusi Playwright, context terisolasi
        │   ├── reporter.ts       # hasil per test: passed/failed/skipped
        │   └── artifacts.ts      # upload screenshot/video/trace ke S3/MinIO
        └── lib/
            ├── browser.ts        # launch/close, sandbox, batas memori
            ├── workspace.ts      # direktori sementara per job + cleanup
            └── logger.ts         # tanpa secret/token di log

tests/
└── e2e/                          # E2E untuk produk QA ini sendiri

docker-compose.yml                # web, api, postgres, redis, worker, minio
```

Folder dibuat saat tahapnya dikerjakan; jangan membuat placeholder kosong.

### 8.3 Alur Job
1. QA memicu run dari UI; API memvalidasi input, menyimpan run berstatus queued, lalu mengirim job.
2. Worker mengambil job, memvalidasi ulang payload, dan menyiapkan workspace sementara.
3. Worker menjalankan Playwright dengan timeout per test dan per run.
4. Hasil per test dikumpulkan; artefak yang diizinkan diunggah ke object storage.
5. Worker memperbarui status run dan hasil di database.
6. API/UI menampilkan status melalui polling atau WebSocket.

### 8.4 Kontrak Job (`packages/shared`)
- **Payload:** `runId`, `projectId`, `testCaseIds`, `environment`, `baseUrl`, `timeoutMs`, dan `schemaVersion`.
- **Result:** `runId`, `status`, `startedAt`, `finishedAt`, serta `tests[]` berisi `testCaseId`, `status`, `durationMs`, `error`, dan `artifacts[]`.
- Kontrak diberi versi agar API dan worker dapat di-deploy terpisah.

### 8.5 Isolasi dan Batas Resource
- Container worker non-root, filesystem read-only kecuali workspace sementara.
- Timeout per test dan per run, batas memori/CPU, serta konkurensi terbatas per worker.
- Akses jaringan hanya ke target environment yang dikonfigurasi, bukan jaringan host bebas.
- Kode test diperlakukan sebagai input tidak tepercaya dan hanya dijalankan di worker terisolasi.
- Secret environment dikirim melalui mekanisme aman; tidak disimpan di payload atau log.

### 8.6 Catatan Keamanan API Environment
- Auth belum diputuskan/diterapkan. Saat auth ditambahkan, endpoint reveal secret (`GET /api/environments/:id/variables/:variableId/reveal`) wajib punya otorisasi per workspace/proyek dan audit akses.
- Secret tetap dimask di response biasa; reveal hanya lewat endpoint terpisah dengan `Cache-Control: no-store`, dan nilainya tidak boleh masuk log.
- `POST /api/environments/:id/test-connection` melakukan request keluar ke URL yang dikonfigurasi pengguna. Saat ini hanya host metadata cloud yang diblokir, dengan timeout 5 detik, redirect tidak diikuti, dan hanya http/https. Saat multi-tenant, perlu allowlist jaringan/egress policy dan validasi IP tujuan (termasuk DNS rebinding).
- Kredensial environment dienkripsi AES-256-GCM dengan key dari env; rotasi key dan manajemen secret belum diimplementasikan.

### 8.7 Tahapan Implementasi
1. `packages/shared` (kontrak job) + modul `test-runs` di API + queue.
2. `workers/playwright` (runner, reporter, artifacts) dengan Dockerfile.
3. `docker-compose.yml` untuk web, api, postgres, redis, worker, dan minio.

### 8.7 Rencana Setup `workers/playwright`

Setup dilakukan bertahap. Jangan membuat koneksi queue, object storage, atau database sebelum kontrak dan endpoint terkait tersedia; worker harus bisa dijalankan dan diuji secara lokal lebih dulu.

**Struktur file tahap pertama**

```text
workers/playwright/
├── package.json              # @qa/playwright-worker + script dev/build/start/typecheck/test
├── tsconfig.json             # strict, output dist/
├── .env.example              # variabel non-secret dan placeholder
├── README.md                 # cara install browser, run lokal, env, dan batasan
├── Dockerfile                # ditambahkan setelah runner stabil
├── src/
│   ├── index.ts              # entrypoint + graceful shutdown
│   ├── config.ts             # env tervalidasi, default, batas resource
│   ├── jobs/
│   │   ├── consumer.ts       # BullMQ; ditambahkan saat queue tersedia
│   │   └── schemas.ts        # validasi payload + schemaVersion
│   ├── runner/
│   │   ├── run-job.ts        # orkestrasi run, timeout global, cleanup
│   │   ├── executor.ts       # Playwright context terisolasi
│   │   ├── reporter.ts       # normalisasi hasil per test
│   │   └── artifacts.ts      # upload S3/MinIO; ditambahkan saat storage tersedia
│   └── lib/
│       ├── browser.ts        # launch/close browser
│       ├── workspace.ts      # direktori sementara per job + cleanup
│       └── logger.ts         # log tanpa secret/token
└── test/
    ├── config.test.ts
    ├── schemas.test.ts
    └── run-job.test.ts
```

**Checklist setup**

| Urutan | Area | Yang disiapkan | Prasyarat |
|---|---|---|---|
| 1 | Package & TypeScript | Package privat `@qa/playwright-worker`, `tsconfig` strict, script `dev`, `build`, `start`, `typecheck`, `test`, serta dependency `playwright` | Tidak ada |
| 2 | Browser lokal | `bunx playwright install chromium`; versi browser mengikuti versi package `playwright` | Setup package |
| 3 | Config | Validasi env saat startup dan gagal cepat; variabel awal `PLAYWRIGHT_HEADLESS`, `RUN_TIMEOUT_MS`, `TEST_TIMEOUT_MS`, `WORKSPACE_ROOT`, `WORKER_CONCURRENCY`, `LOG_LEVEL` | Setup package |
| 4 | Logging | Log terstruktur dengan `runId`/`jobId`, tanpa payload, token, atau secret | Config |
| 5 | Workspace | Direktori sementara per job, nama unik, dan cleanup di `finally` termasuk saat timeout | Config |
| 6 | Browser lifecycle | Launch/close yang aman, context terisolasi per job, dan penutupan saat shutdown | Workspace |
| 7 | Executor | Menjalankan test terkontrol dengan timeout per test dan per run; tidak mengeksekusi shell bebas | Browser lifecycle |
| 8 | Reporter | Hasil `passed`/`failed`/`skipped`, durasi, error yang sudah disanitasi, dan daftar artefak | Executor |
| 9 | Validasi job | Schema payload dari `packages/shared`, cek `schemaVersion`, dan tolak payload tidak dikenal sebelum browser dijalankan | Kontrak shared |
| 10 | Queue consumer | BullMQ worker, konkurensi terbatas, retry, dan graceful shutdown | API producer + Redis |
| 11 | Artefak | Upload screenshot/video/trace ke S3/MinIO dengan batas ukuran dan nama yang aman | Storage tersedia |
| 12 | Docker | Image Playwright resmi dengan versi yang sama, user non-root, filesystem read-only kecuali workspace, tmpfs, dan batas CPU/memori | Runner stabil |
| 13 | Test | Unit test untuk config, validasi payload, timeout, dan cleanup; satu smoke test memakai halaman fixture lokal | Tahap 1–8 |

**Batasan awal**
- Worker hanya menerima job tervalidasi; kode test pengguna diperlakukan sebagai input tidak tepercaya.
- Jangan menambahkan Redis, S3, atau Prisma ke worker sebelum integrasinya benar-benar dibutuhkan.
- `.env.example` hanya berisi placeholder; secret asli tidak boleh masuk repository atau log.

### 8.8 Roadmap Eksekusi Bertahap (Deklaratif → Sandbox → Code Mode)

Prinsip: API/web adalah *control plane*, eksekusi hanya di worker. Jalur deklaratif dipertahankan untuk kasus umum, sedangkan kode Playwright asli dibuka belakangan sebagai jalur lanjutan yang terisolasi. Kode test pengguna selalu diperlakukan sebagai input tidak tepercaya.

#### Tahap A — Perluas eksekusi deklaratif (aman, deterministik)
- UI: tambah aksi `select`, `hover`, `waitFor`, `assertUrl`, `screenshot`, `uploadFile`, dan `assertCount`.
- API: dukung assertion schema JSON, response time, header, dan chaining variabel antar step.
- Kontrak `packages/shared` tetap versioned; executor tidak mengeksekusi shell atau kode bebas.
- Kriteria selesai: test case UI dan API contoh berjalan end-to-end dari UI sampai `TestRunResult` dengan artefak.

#### Tahap B — Fondasi sandbox (wajib sebelum code mode)
- Eksekusi di subprocess/container ephemeral per run: non-root, root filesystem read-only, workspace `tmpfs`, tanpa Docker socket dan tanpa volume host.
- Batas keras: timeout per step/run, CPU, memory, jumlah proses, ukuran output, dan ukuran artefak.
- Egress allowlist hanya ke target environment; blok metadata cloud (`169.254.169.254`), Postgres, Redis, MinIO, dan jaringan internal lain.
- Env minimal dan scoped: hanya `BASE_URL` dan variabel yang dibutuhkan test; secret diambil sesuai kebutuhan, tidak pernah seluruh isi environment.
- Reporter JSON yang stabil (stdout/file) agar hasil dapat dipetakan ke `TestRunResult`; error dan artefak disanitasi.
- Opsi hardening lebih kuat: gVisor/Firecracker atau container sekali pakai.
- Kriteria selesai: test berisi percobaan akses jaringan terlarang, fork bomb, dan penulisan di luar workspace gagal secara terkendali tanpa memengaruhi host.

#### Tahap C — Code mode (kode Playwright asli)
- Kontrak job baru `kind: 'code'`: `files[]` (`path`, `content`), `entry`, `timeoutMs`, `environment`, dan variabel scoped. Validasi path (tanpa `..`, absolut, atau symlink keluar workspace).
- Worker menulis file ke workspace sementara, menjalankan `@playwright/test`/`bun test` sebagai child process di sandbox Tahap B, lalu mem-parse reporter JSON.
- Kumpulkan trace, screenshot, video, dan log; upload hanya artefak yang diizinkan.
- Pisahkan pool/antrean worker untuk kode tidak tepercaya bila volume sudah tinggi.
- Kriteria selesai: satu file spec Playwright buatan user berjalan, menghasilkan passed/failed + trace, dan tidak dapat mengakses DB/Redis/MinIO host.

#### Tahap D — AI-assisted drafting
- AI hanya membuat draft test case/kode; manusia wajib mereview dan menyetujui sebelum eksekusi.
- Draft disimpan berversi dan hasil eksekusi diaudit (siapa, kapan, environment, revisi test case).
- Prompt dan output AI tidak pernah memuat secret environment.

#### Checklist best practice eksekusi
- Satu browser context per test; `trace: 'on-first-retry'`, screenshot saat gagal, retry terbatas.
- Selector stabil (`data-testid`), assertion web-first, tanpa sleep tetap.
- Hasil idempotent: `upsert` per `(runId, testCaseId)`; status run final setelah semua hasil terkumpul.
- `jobPayload` di DB hanya metadata; secret tidak masuk payload, log, atau artefak.
- Setiap tahap punya test keamanan dan test fungsional sendiri sebelum tahap berikutnya dibuka.

#### Keputusan yang masih terbuka
- Strategi sandbox: subprocess + resource limit, container ephemeral, atau microVM.
- Apakah code mode tersedia untuk semua user atau hanya role tertentu.
- Kebijakan retensi artefak dan batas ukuran per run.

## 9. Kebutuhan Non-Fungsional
- Hak akses membatasi data berdasarkan workspace/proyek.
- Data sensitif dan kredensial AI ditangani dengan aman.
- Aktivitas penting dan perubahan test case dapat ditelusuri.
- UI dapat digunakan pada desktop dan perangkat mobile.
- Kegagalan layanan AI tidak menghilangkan draft atau data yang sudah disimpan.

## 10. Metrik Keberhasilan Awal
- Waktu rata-rata dari requirement menjadi test case yang disetujui.
- Persentase draft test case AI yang dipakai setelah ditinjau.
- Persentase draft Playwright yang dapat digunakan setelah sedikit atau tanpa perubahan.
- Cakupan automation per proyek.
- Tingkat keberhasilan dan frekuensi penggunaan fitur inti.

## 11. Risiko dan Mitigasi
- **Kode AI tidak akurat atau rapuh:** tampilkan sebagai draft, sertakan konteks, dan wajibkan review QA.
- **Biaya atau ketergantungan layanan AI:** pantau penggunaan dan sediakan alur manual yang tetap berfungsi.
- **Kebocoran requirement atau source code:** minimalkan data yang dikirim, lindungi kredensial, dan jelaskan pemrosesan data.
- **Ruang lingkup melebar:** tunda integrasi eksternal hingga kebutuhan dasar teruji.

## 12. Keputusan yang Perlu Ditentukan
- Produk akan dipakai internal atau ditawarkan sebagai SaaS multi-tenant?
- Integrasi awal apa yang paling penting: GitHub/GitLab, Jira, atau Azure DevOps?
- Apakah hasil run cukup diimpor, atau MVP harus menjalankan Playwright?
- Model AI apa yang boleh digunakan dan bagaimana kebijakan penyimpanan datanya?
- Siapa pengguna pilot dan bagaimana cara mengukur keberhasilan MVP?

## 13. Rencana Inisialisasi Backend (`apps/api` + `packages/database`)

Rencana implementasi tahap 1. Arsitektur worker Playwright ada di section 8 dan tidak diduplikasi di sini.

### 13.1 Ruang Lingkup
- Membuat `apps/api` (NestJS + TypeScript) dan `packages/database` (Prisma + PostgreSQL) sebagai fondasi backend.
- Frontend web tidak diubah.
- Auth, modul domain, worker Playwright, Docker Compose, dan CI di luar scope tahap ini.

### 13.2 Interface Awal
- `GET /api/health` → `200` dengan body `{ "status": "ok", "service": "qa-api", "timestamp": "<ISO-8601>" }`.
- Global prefix `api`; belum ada endpoint lain.
- Env API (`apps/api/.env`): `PORT` (default `3000`) dan `CORS_ORIGIN` (default `http://localhost:5173`).
- Env database (`packages/database/.env`): `DATABASE_URL` (contoh sintetis `postgresql://postgres:postgres@localhost:5432/qa_automation?schema=public`).
- `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`, `transform`) dengan `class-validator`/`class-transformer`.
- Prisma memakai datasource PostgreSQL tanpa model, migration, atau client singleton yang diimpor API.

### 13.3 `apps/api` (package `@qa/api`)
- Dependency: `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `@nestjs/config`, `class-validator`, `class-transformer`, `reflect-metadata`, `rxjs`.
- Dev dependency: `@nestjs/cli`, `@nestjs/schematics`, `@nestjs/testing`, `@types/express`, `@types/jest`, `@types/node`, `@types/supertest`, `jest`, `supertest`, `ts-jest`, `typescript`.
- Scripts: `dev` (`nest start --watch`), `build` (`nest build`), `start` (`node dist/main`), `typecheck` (`tsc --noEmit`), `test` (Jest), `test:e2e` (Jest config e2e).
- Konfigurasi: CommonJS, decorator metadata aktif, target ES2023, `strict: true`, output `dist/`, tanpa path alias.
- File utama: `src/main.ts`, `src/app.setup.ts` (`configureApp` dipakai bersama main dan e2e), `src/app.module.ts`, `src/modules/health/health.module.ts`, `src/modules/health/health.controller.ts`, unit test controller, e2e test health, dan `.env.example`.
- `configureApp`: set global prefix `api`, ValidationPipe global, CORS dari env, dan shutdown hooks.

### 13.4 `packages/database` (package `@qa/database`)
- Inisialisasi dengan `bunx prisma init --datasource-provider postgresql`; schema hasil scaffold di-commit tanpa model.
- Dependency `@prisma/client`; devDependency `prisma`.
- Scripts: `db:generate`, `db:validate`, `db:migrate`, `db:studio`.
- `.env.example` berisi `DATABASE_URL` sintetis.
- Path generated client lokal (jika ada) di-ignore di `.gitignore`.

### 13.5 Root dan Dokumentasi
- Root `package.json`: pertahankan `dev` untuk web, tambah `dev:api`; `build` dan `typecheck` eksplisit untuk web + API; tambah `db:generate`, `db:validate`, `db:migrate` yang meneruskan ke `@qa/database`.
- `README.md`: perbarui Status dan tambahkan perintah singkat (`bun install`, `bun run dev`, `bun run dev:api`, `bun run db:generate`).

### 13.6 Verifikasi
1. `bun install` berhasil dan lockfile berubah.
2. `bun run typecheck` dan `bun run build` (web + API) lolos.
3. Unit test dan e2e test API lolos.
4. `bun run db:validate` dan `bun run db:generate` lolos tanpa koneksi database.
5. Manual: `curl http://localhost:3000/api/health` mengembalikan `200` sesuai interface; web tetap berjalan.
6. `git status` bersih dari artifact (`dist`, `.env`, generated client).

### 13.7 Asumsi dan Default
- Port API `3000`, web Vite `5173`, prefix global `api`.
- Node 22 tersedia sebagai runtime; Bun 1.4.2 tetap package manager workspace.
- Dependency memakai versi stabil terakhir yang di-resolve Bun; tidak mengubah pilihan stack.
- Migration belum dibuat karena belum ada model; `db:migrate` hanya disiapkan.

## 14. Status Implementasi dan Pekerjaan Berikutnya

Diperbarui: 13 Desember 2026. Checklist ini disimpan agar konteks tidak hilang antar sesi.

### Sudah selesai
- [x] CRUD TestRun + integrasi frontend.
- [x] Queue producer BullMQ dan worker consumer; status run `queued → running → passed/failed`.
- [x] Executor API steps (`fetch`, expectation, extraction, variabel environment).
- [x] Aksi UI deklaratif tambahan: `select`, `hover`, `waitFor`, `assertUrl`, `assertCount`.
- [x] Fondasi sandbox: timeout, kill process group, batas output, env allowlist, path guard, target guard + resolusi DNS anti-rebinding.
- [x] Code mode: kontrak `CodeRunJob`, executor sandbox, integrasi API/DB/frontend.
- [x] AI-assisted drafting: endpoint draft, provider OpenAI-compatible, halaman Settings AI provider, rate limit.
- [x] Artifact viewer: endpoint proxy S3/MinIO dan tampilan screenshot/trace di detail run.

### Berikutnya (prioritas)
- [x] Perbaiki target/selector test case login `app.kiriminaja.com` (`#email`, `#password`, `button[type=submit]`). Masih perlu variabel `username`/`password` di environment agar login benar-benar berhasil.
- [x] Perbaiki test case negatif: expectation diubah ke `404`; run verifikasi 3/3 passed. `apiAdminKey` sudah tidak dipakai test case mana pun.
- [ ] Live browser view di Docker (Xvfb + x11vnc/noVNC).
- [ ] Auth/otorisasi API, egress policy di level container, retensi/redaksi artefak.
- [ ] Draft AI berversi + audit trail.
