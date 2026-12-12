import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle, ArrowLeft, Bug, CheckCircle2, Clock, Download, Flag,
  Image as ImageIcon, RefreshCw, RotateCcw, Search, Server, Share2,
  SkipForward, Timer, Workflow, XCircle,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { runResults, testRuns, workerTimelines, type RunResultItem } from './test-runs-data';

const uiTabs = ['steps', 'video', 'screenshots', 'trace', 'console', 'network', 'error'] as const;
const apiTabs = ['response', 'request', 'assertions', 'timing', 'error'] as const;

export function TestRunDetailPage() {
  const { runId = 'R-2048' } = useParams();
  const run = testRuns.find((item) => item.id === `#${runId}`) ?? testRuns[0];

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RunResultItem['status']>('all');
  const [selectedId, setSelectedId] = useState(runResults[0].id);
  const [attempt, setAttempt] = useState('3');
  const [uiTab, setUiTab] = useState<(typeof uiTabs)[number]>('steps');
  const [apiTab, setApiTab] = useState<(typeof apiTabs)[number]>('response');

  const total = run.passed + run.failed + run.skipped;
  const passPct = total > 0 ? Math.round((run.passed / total) * 100) : 0;
  const failPct = total > 0 ? Math.round((run.failed / total) * 100) : 0;
  const skipPct = Math.max(0, 100 - passPct - failPct);

  const q = query.trim().toLowerCase();
  const filteredResults = runResults.filter((item) => {
    const matchQ = !q || `${item.title} ${item.suite}`.toLowerCase().includes(q);
    const matchS = statusFilter === 'all' || item.status === statusFilter;
    return matchQ && matchS;
  });

  const suiteGroups = [...new Set(filteredResults.map((r) => r.suite))].map((suiteName) => ({
    suiteName,
    items: filteredResults.filter((r) => r.suite === suiteName),
  }));

  const selected = runResults.find((r) => r.id === selectedId) ?? runResults[0];

  return (
    <AppShell pageTitle={`Run ${run.id}`}>
      <div className="mx-auto flex max-w-[1600px] flex-col gap-3">
        {/* Run Header */}
        <section aria-label="Run summary header" className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-border bg-card p-4">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/test-runs" className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
                <ArrowLeft className="size-3.5" />
                <span>Test Runs</span>
              </Link>
              <span className="text-muted-foreground">/</span>
              <h1 className="text-lg font-semibold tracking-tight">
                {run.suite} · {run.id}
              </h1>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                run.status === 'Passed'
                  ? 'bg-success/15 text-success'
                  : run.status === 'Failed'
                    ? 'bg-destructive/15 text-destructive'
                    : 'bg-warning/15 text-warning'
              }`}>
                <AlertTriangle className="size-3" />
                <span>{run.status}</span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><Server className="size-3.5" /> {run.environment}</span>
              <span className="inline-flex items-center gap-1"><Workflow className="size-3.5" /> {run.triggeredBy} ({run.branch})</span>
              <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> Started {run.startedAt}</span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px]"><Timer className="size-3.5" /> {run.duration}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <Button type="button" size="sm">
              <RotateCcw className="size-3.5" />
              Re-run failed
            </Button>
            <Button type="button" size="sm" variant="outline">
              <RefreshCw className="size-3.5" />
              Re-run all
            </Button>
            <Button type="button" size="sm" variant="outline">
              <Share2 className="size-3.5" />
              Share
            </Button>
            <Button type="button" size="sm" variant="outline">
              <Download className="size-3.5" />
              Download report
            </Button>
          </div>
        </section>

        {/* Summary Row: Donut + Counts + Parallel Workers Gantt */}
        <section aria-label="Run metrics and worker timeline" className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="flex items-center gap-5 rounded-lg border border-border bg-card p-4 lg:col-span-5">
            <div className="relative flex size-20 shrink-0 items-center justify-center">
              <svg viewBox="0 0 36 36" className="size-20 -rotate-90" aria-label={`${passPct}% passed`}>
                <circle cx="18" cy="18" r="15.915" fill="none" className="stroke-muted" strokeWidth="3.5" />
                <circle cx="18" cy="18" r="15.915" fill="none" className="stroke-success" strokeWidth="3.5" strokeDasharray={`${passPct} 100`} strokeDashoffset="0" />
                <circle cx="18" cy="18" r="15.915" fill="none" className="stroke-destructive" strokeWidth="3.5" strokeDasharray={`${failPct} 100`} strokeDashoffset={`-${passPct}`} />
                <circle cx="18" cy="18" r="15.915" fill="none" className="stroke-muted-foreground/40" strokeWidth="3.5" strokeDasharray={`${skipPct} 100`} strokeDashoffset={`-${passPct + failPct}`} />
              </svg>
              <span className="absolute font-mono text-xs font-semibold tabular-nums">{passPct}%</span>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-2">
              <div>
                <span className="block text-[11px] font-medium text-muted-foreground">Passed</span>
                <span className="text-base font-semibold text-success tabular-nums">{run.passed}</span>
              </div>
              <div>
                <span className="block text-[11px] font-medium text-muted-foreground">Failed</span>
                <span className="text-base font-semibold text-destructive tabular-nums">{run.failed}</span>
              </div>
              <div>
                <span className="block text-[11px] font-medium text-muted-foreground">Skipped</span>
                <span className="text-base font-semibold text-muted-foreground tabular-nums">{run.skipped}</span>
              </div>
              <div>
                <span className="block text-[11px] font-medium text-muted-foreground">Total Duration</span>
                <span className="font-mono text-sm font-medium tabular-nums">{run.duration}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-card p-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Parallel Workers Timeline (4 workers)</span>
              <span className="font-mono text-[11px] text-muted-foreground">0s — 134s</span>
            </div>
            <div className="flex flex-col gap-1.5 font-mono text-[11px]">
              {workerTimelines.map((w) => (
                <div key={w.worker} className="flex items-center gap-2">
                  <span className="w-16 shrink-0 text-muted-foreground">{w.worker}</span>
                  <div className="flex h-3 flex-1 gap-0.5 rounded-sm bg-muted/50 p-0.5">
                    {w.segments.map((seg, i) => (
                      <span key={i} title={seg.title} className={`h-full rounded-sm ${seg.cls}`} style={{ width: seg.w }} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Two-Pane Detail Layout */}
        <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
          {/* Left Pane (360px): Test Results Grouped by Suite */}
          <aside aria-label="Test results list" className="flex w-full shrink-0 flex-col overflow-hidden rounded-lg border border-border bg-card lg:w-[360px]">
            <div className="flex flex-col gap-2 border-b border-border p-2.5">
              <div className="flex items-center gap-1.5 rounded border border-input bg-muted/40 px-2.5 py-1">
                <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <input
                  aria-label="Search test results"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search test results..."
                  className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
                />
              </div>

              <div className="flex flex-wrap gap-1">
                {([
                  { id: 'all', label: `All (${runResults.length})`, cls: '' },
                  { id: 'Failed', label: 'Failed (2)', cls: 'text-destructive' },
                  { id: 'Passed', label: 'Passed (1)', cls: 'text-success' },
                  { id: 'Flaky', label: 'Flaky (1)', cls: 'text-warning' },
                  { id: 'Skipped', label: 'Skipped (1)', cls: 'text-muted-foreground' },
                ] as const).map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setStatusFilter(chip.id)}
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors ${
                      statusFilter === chip.id ? 'bg-primary text-primary-foreground' : `bg-muted ${chip.cls}`
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 divide-y divide-border overflow-y-auto">
              {suiteGroups.map((group) => (
                <div key={group.suiteName}>
                  <div className="flex items-center justify-between bg-muted/40 px-3 py-1.5 text-[11px] font-medium text-muted-foreground">
                    <span>{group.suiteName}</span>
                    <span className="font-mono">{group.items.length} cases</span>
                  </div>
                  <div className="divide-y divide-border">
                    {group.items.map((item) => {
                      const active = item.id === selected.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedId(item.id)}
                          className={`flex w-full items-start justify-between gap-2 px-3 py-2.5 text-left transition-colors ${
                            active ? 'border-l-2 border-primary bg-primary/5' : 'hover:bg-muted/40'
                          }`}
                        >
                          <div className="flex min-w-0 items-start gap-2">
                            {item.status === 'Failed' && <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />}
                            {item.status === 'Passed' && <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />}
                            {item.status === 'Flaky' && <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />}
                            {item.status === 'Skipped' && <SkipForward className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
                            <div className="min-w-0">
                              <span className="block truncate text-xs font-medium">{item.title}</span>
                              <span className="mt-0.5 inline-flex items-center gap-1.5">
                                <span className={`rounded-sm px-1.5 py-0.5 text-[10px] font-medium ${
                                  item.kind === 'UI' ? 'bg-primary/10 text-primary' : 'bg-success/15 text-success'
                                }`}>
                                  {item.kind}
                                </span>
                                {item.note && (
                                  <span className={`font-mono text-[11px] ${
                                    item.status === 'Failed' ? 'text-destructive' : item.status === 'Flaky' ? 'text-warning' : 'text-muted-foreground'
                                  }`}>
                                    {item.note}
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{item.duration}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* Right Pane: Selected Test Result Detail */}
          <section aria-label="Selected test result detail" className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-3.5">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h2 className="truncate text-sm font-semibold">{selected.title}</h2>
                {selected.kind === 'UI' && (
                  <select
                    aria-label="Retry attempt"
                    value={attempt}
                    onChange={(e) => setAttempt(e.target.value)}
                    className="h-7 rounded border border-border bg-muted/40 px-2 font-mono text-[11px] outline-none"
                  >
                    <option value="1">Attempt 1 (Failed)</option>
                    <option value="2">Attempt 2 (Failed)</option>
                    <option value="3">Attempt 3 (Failed)</option>
                  </select>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <Button type="button" size="sm" variant="outline" className="h-7 text-xs">
                  <Bug className="size-3.5 text-primary" />
                  Create bug ticket
                </Button>
                <Button type="button" size="sm" variant="outline" className="h-7 text-xs">
                  <RotateCcw className="size-3.5" />
                  Re-run this test
                </Button>
                <Button type="button" size="sm" variant="outline" className="h-7 border-warning/40 bg-warning/10 text-xs text-warning hover:bg-warning/15">
                  <Flag className="size-3.5" />
                  Mark as flaky
                </Button>
              </div>
            </div>

            {selected.kind === 'UI' ? (
              <div className="flex min-h-0 flex-1 flex-col">
                <div role="tablist" aria-label="UI test result sections" className="flex items-center gap-4 overflow-x-auto border-b border-border bg-muted/30 px-4">
                  {uiTabs.map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={uiTab === tab}
                      onClick={() => setUiTab(tab)}
                      className={`whitespace-nowrap border-b-2 py-2 text-xs font-medium capitalize transition-colors ${
                        uiTab === tab
                          ? tab === 'error' ? 'border-destructive text-destructive' : 'border-primary text-primary'
                          : tab === 'error' ? 'border-transparent text-destructive' : 'border-transparent text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {uiTab === 'steps' && (
                  <div className="flex flex-col gap-2.5 overflow-y-auto p-4">
                    <div className="flex items-center justify-between gap-3 rounded border border-border p-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <CheckCircle2 className="size-4 shrink-0 text-success" />
                        <span className="font-mono text-[11px] text-muted-foreground">1.</span>
                        <span className="text-xs font-medium">Navigate</span>
                        <span className="truncate font-mono text-[11px] text-muted-foreground">https://staging.acme.shop/checkout</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-[11px] text-muted-foreground">0.62s</span>
                        <span className="grid h-7 w-12 place-items-center rounded border border-border bg-muted/40 text-muted-foreground" title="Step 1 screenshot">
                          <ImageIcon className="size-3.5" />
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded border border-border p-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <CheckCircle2 className="size-4 shrink-0 text-success" />
                        <span className="font-mono text-[11px] text-muted-foreground">2.</span>
                        <span className="text-xs font-medium">Click</span>
                        <span className="truncate font-mono text-[11px] text-muted-foreground">[data-testid="pay-visa-btn"]</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-[11px] text-muted-foreground">0.34s</span>
                        <span className="grid h-7 w-12 place-items-center rounded border border-border bg-muted/40 text-muted-foreground" title="Step 2 screenshot">
                          <ImageIcon className="size-3.5" />
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 rounded border border-destructive/50 bg-destructive/5 p-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2">
                          <XCircle className="size-4 shrink-0 text-destructive" />
                          <span className="font-mono text-[11px] text-destructive">3.</span>
                          <span className="text-xs font-medium">Click</span>
                          <span className="truncate font-mono text-[11px]">[data-testid="confirm-3ds-btn"]</span>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-destructive">10.02s (Timed out)</span>
                      </div>

                      <div className="flex flex-col gap-1.5 rounded border border-destructive/30 bg-card p-2.5 font-mono text-[11px]">
                        <p className="text-destructive">TimeoutError: locator('[data-testid="confirm-3ds-btn"]') waiting for element to be visible (10000ms)</p>
                        <pre className="overflow-x-auto text-muted-foreground">{`    at CheckoutPage.confirm3DS (tests/checkout/visa-3ds.spec.ts:48:18)\n    at async TestRunner.executeStep (node_modules/@testflow/core/runner.js:112:5)`}</pre>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-medium">Screenshot Diff</span>
                          <span className="rounded-full bg-destructive/15 px-2 py-0.5 font-mono text-destructive">14.2% pixel diff</span>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div className="rounded border border-border bg-card p-2.5">
                            <span className="mb-1 block text-[11px] font-medium text-success">Expected</span>
                            <div className="grid h-20 place-items-center rounded border border-border bg-muted/30">
                              <span className="rounded border border-primary/30 bg-primary/15 px-3 py-1 text-[11px] font-medium text-primary">Confirm 3DS</span>
                            </div>
                          </div>
                          <div className="rounded border border-destructive/40 bg-card p-2.5">
                            <span className="mb-1 block text-[11px] font-medium text-destructive">Actual</span>
                            <div className="grid h-20 place-items-center rounded border border-dashed border-destructive/50 bg-muted/30 font-mono text-[11px] text-destructive">
                              [3DS iframe blank]
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="rounded border border-border bg-card p-2.5">
                        <span className="mb-1 block text-[11px] font-medium text-muted-foreground">DOM Snapshot at Failure</span>
                        <pre className="overflow-x-auto font-mono text-[11px]">{`<div class="modal-3ds-backdrop" data-state="loading">\n  <iframe src="https://3ds.stripe.com/..." title="3DS Challenge" hidden></iframe>\n</div>`}</pre>
                      </div>
                    </div>
                  </div>
                )}

                {uiTab === 'video' && <div className="p-4 text-xs">Video recording player (0:14 · 1080p MP4)</div>}
                {uiTab === 'screenshots' && <div className="p-4 text-xs">3 captured screenshots across steps 1–3.</div>}
                {uiTab === 'trace' && <div className="p-4 text-xs">Playwright trace archive ready (trace-R2048-TC1024.zip).</div>}
                {uiTab === 'console' && <div className="p-4 font-mono text-[11px]">[error] Failed to load 3DS challenge frame: ERR_TIMED_OUT</div>}
                {uiTab === 'network' && <div className="p-4 font-mono text-[11px]">POST /v2/payments/3ds-init → 504 Gateway Timeout (10002ms)</div>}
                {uiTab === 'error' && <div className="p-4 font-mono text-[11px] text-destructive">TimeoutError: locator('[data-testid="confirm-3ds-btn"]') waiting for element to be visible</div>}
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col">
                <div role="tablist" aria-label="API test result sections" className="flex items-center gap-4 border-b border-border bg-muted/30 px-4">
                  {apiTabs.map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={apiTab === tab}
                      onClick={() => setApiTab(tab)}
                      className={`border-b-2 py-2 text-xs font-medium capitalize transition-colors ${
                        apiTab === tab
                          ? tab === 'error' ? 'border-destructive text-destructive' : 'border-success text-success'
                          : tab === 'error' ? 'border-transparent text-destructive' : 'border-transparent text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col gap-4 overflow-y-auto p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-border bg-muted/30 p-2.5 font-mono text-[11px]">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="rounded bg-success/15 px-1.5 py-0.5 text-success">POST</span>
                      <span className="truncate">https://api.staging.acme.shop/v2/cart/apply-promo</span>
                    </div>
                    <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-destructive">500 Internal Server Error</span>
                  </div>

                  {apiTab === 'response' && (
                    <div className="flex flex-col gap-3">
                      <div className="rounded border border-border bg-muted/30 p-3 font-mono text-[11px]">
                        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Response Headers</div>
                        <div className="grid grid-cols-[140px_1fr] gap-y-1 text-muted-foreground">
                          <span>content-type</span><span className="text-foreground">application/json; charset=utf-8</span>
                          <span>x-request-id</span><span className="text-foreground">req_79f3a02c1</span>
                          <span>cache-control</span><span className="text-foreground">no-store</span>
                        </div>
                      </div>
                      <div>
                        <div className="mb-1.5 text-[11px] font-medium text-muted-foreground">Response Body (124 B)</div>
                        <pre className="overflow-x-auto rounded border border-border bg-muted/30 p-3 font-mono text-[11px]">{`{\n  "error": "PROMO_SERVICE_UNAVAILABLE",\n  "message": "Upstream discount engine timed out after 750ms"\n}`}</pre>
                      </div>
                    </div>
                  )}

                  {apiTab === 'request' && (
                    <div className="flex flex-col gap-3">
                      <div className="rounded border border-border bg-muted/30 p-3 font-mono text-[11px]">
                        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Request Headers</div>
                        <div className="grid grid-cols-[140px_1fr] gap-y-1 text-muted-foreground">
                          <span>Authorization</span><span className="text-foreground">Bearer ••••••••9a2c</span>
                          <span>Content-Type</span><span className="text-foreground">application/json</span>
                          <span>Accept</span><span className="text-foreground">application/json</span>
                        </div>
                      </div>
                      <div>
                        <div className="mb-1.5 text-[11px] font-medium text-muted-foreground">Request Body</div>
                        <pre className="overflow-x-auto rounded border border-border bg-muted/30 p-3 font-mono text-[11px]">{`{\n  "cartId": "crt_48102",\n  "promoCode": "SAVE20"\n}`}</pre>
                      </div>
                    </div>
                  )}

                  {apiTab === 'assertions' && (
                    <div className="overflow-hidden rounded border border-border">
                      <table className="w-full border-collapse text-left font-mono text-[11px]">
                        <thead className="border-b border-border bg-muted/40">
                          <tr>
                            <th className="px-3 py-2">Assertion</th>
                            <th className="px-3 py-2">Expected</th>
                            <th className="px-3 py-2">Actual</th>
                            <th className="px-3 py-2 text-right">Result</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          <tr>
                            <td className="px-3 py-2">Status code</td>
                            <td className="px-3 py-2">200</td>
                            <td className="px-3 py-2 text-destructive">500</td>
                            <td className="px-3 py-2 text-right text-destructive">FAIL</td>
                          </tr>
                          <tr>
                            <td className="px-3 py-2">Response time</td>
                            <td className="px-3 py-2">&lt; 1000ms</td>
                            <td className="px-3 py-2 text-success">840ms</td>
                            <td className="px-3 py-2 text-right text-success">PASS</td>
                          </tr>
                          <tr>
                            <td className="px-3 py-2">JSON $.discountAmount</td>
                            <td className="px-3 py-2">exists</td>
                            <td className="px-3 py-2 text-destructive">undefined</td>
                            <td className="px-3 py-2 text-right text-destructive">FAIL</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}

                  {apiTab === 'timing' && (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium">Timing Breakdown (840 ms)</span>
                          <span className="font-mono text-muted-foreground">DNS 4ms · Connect 8ms · TLS 12ms · TTFB 780ms · Download 36ms</span>
                        </div>
                        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
                          <div className="h-full w-[2%] bg-primary" title="DNS 4ms" />
                          <div className="h-full w-[3%] bg-warning" title="Connect 8ms" />
                          <div className="h-full w-[4%] bg-secondary" title="TLS 12ms" />
                          <div className="h-full w-[85%] bg-destructive" title="TTFB 780ms" />
                          <div className="h-full w-[6%] bg-success" title="Download 36ms" />
                        </div>
                      </div>
                      <div className="divide-y divide-border rounded border border-border font-mono text-[11px]">
                        {[
                          ['DNS Lookup', '4 ms'],
                          ['TCP Connect', '8 ms'],
                          ['TLS Handshake', '12 ms'],
                          ['Waiting (TTFB)', '780 ms'],
                          ['Content Download', '36 ms'],
                        ].map(([phase, ms]) => (
                          <div key={phase} className="flex items-center justify-between px-3 py-2">
                            <span className="text-muted-foreground">{phase}</span>
                            <span>{ms}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {apiTab === 'error' && (
                    <div className="flex flex-col gap-2 rounded border border-destructive/40 bg-destructive/10 p-3 font-mono text-[11px]">
                      <div className="font-medium text-destructive">AssertionError: Expected status code 200 but received 500 (PROMO_SERVICE_UNAVAILABLE)</div>
                      <pre className="overflow-x-auto text-muted-foreground">{`    at PromoApiSpec (tests/api/apply-promo.spec.ts:24:12)\n    at async ApiRunner.execute (node_modules/@testflow/api/runner.js:88:7)`}</pre>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
