FROM oven/bun:1.4.2-slim

WORKDIR /app
ENV NODE_ENV=production
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

COPY package.json bun.lock pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/database/package.json packages/database/
COPY packages/shared/package.json packages/shared/
COPY workers/playwright/package.json workers/playwright/
RUN bun install --filter @qa/playwright-worker --filter @qa/database --frozen-lockfile

COPY packages/database packages/database
COPY packages/shared packages/shared
COPY workers/playwright workers/playwright

RUN DATABASE_URL=postgresql://postgres:postgres@localhost:5432/qa_automation bun run --filter @qa/database db:generate
RUN cd workers/playwright && bunx playwright install --with-deps chromium

RUN apt-get update && apt-get install -y --no-install-recommends bubblewrap \
  && rm -rf /var/lib/apt/lists/*

RUN chown -R bun:bun /app /ms-playwright
USER bun

WORKDIR /app/workers/playwright
CMD ["bun", "run", "src/index.ts", "--queue"]
