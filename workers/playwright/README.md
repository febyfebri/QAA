# Playwright Worker

Worker terpisah untuk menjalankan test Playwright tanpa menjalankan browser di proses web atau API.

Tahap ini masih lokal dan satu kali jalan (one-shot). Upload artefak ke S3/MinIO sudah tersedia; queue BullMQ dan database belum disambungkan.

## Setup

```bash
bun install
bunx playwright install chromium
cp .env.example .env
```

## Menjalankan job

```bash
bun run start /path/to/job.json
```

Job adalah JSON dengan kontrak dari `@qa/shared`:

```json
{
  "schemaVersion": 1,
  "runId": "run-001",
  "projectId": "project-001",
  "testCaseIds": ["tc-001"],
  "environment": { "name": "Local" },
  "baseUrl": "http://127.0.0.1:3000",
  "timeoutMs": 30000,
  "tests": [
    {
      "testCaseId": "tc-001",
      "name": "Halaman utama tampil",
      "steps": [
        { "action": "navigate", "url": "/" },
        { "action": "assertVisible", "selector": "h1" },
        { "action": "assertText", "selector": "h1", "expected": "QA Automation" }
      ]
    }
  ]
}
```

Step yang didukung: `navigate`, `click`, `type`, `assertText`, dan `assertVisible`.

## Artefak S3

Isi `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, dan `S3_BUCKET` untuk mengaktifkan upload. Jika semuanya kosong, artefak tidak dibuat.

Saat test gagal, worker menyimpan screenshot dan Playwright trace lalu mengunggahnya ke:

```text
runs/<runId>/<testCaseId>/screenshot.png
runs/<runId>/<testCaseId>/trace.zip
```

Untuk MinIO lokal: `S3_ENDPOINT=http://127.0.0.1:9000` dan `S3_FORCE_PATH_STYLE=true`.

## Pemeriksaan

```bash
bun run typecheck
bun test
```

## Batasan

- Kode test diperlakukan sebagai input tidak tepercaya; worker hanya menjalankan step yang sudah divalidasi.
- Secret tidak boleh ditaruh di payload job atau log.
- Browser berjalan di worker ini, bukan di proses API/web.
- Artefak hanya diunggah saat test gagal; file sementara selalu dibersihkan dari workspace.
