import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle, ArrowLeft, Ban, CheckCircle2, Clock, Hourglass, Loader2,
  Search, Server, SkipForward, Timer, User, Workflow, XCircle,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { API_BASE_URL } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { formatDateTime, toRunItem, toRunResultItem, type RunResultItem } from './test-runs-data';
import { useCancelTestRun, useTestRun } from './test-runs-api';

export function TestRunDetailPage() {
  const { runId } = useParams();
  const runQuery = useTestRun(runId);
  const cancelRun = useCancelTestRun();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RunResultItem['status']>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (runQuery.isLoading) {
    return (
      <AppShell pageTitle="Run">
        <p className="text-sm text-muted-foreground">Loading run…</p>
      </AppShell>
    );
  }

  if (runQuery.error || !runQuery.data) {
    return (
      <AppShell pageTitle="Run">
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-destructive">
            Gagal memuat run: {runQuery.error?.message ?? 'tidak ditemukan'}
          </p>
          <Link to="/test-runs" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            <ArrowLeft className="size-3.5" /> Kembali ke Test Runs
          </Link>
        </div>
      </AppShell>
    );
  }

  const run = runQuery.data;
  const item = toRunItem(run);
  const results = run.results.map((result) => toRunResultItem(run, result));
  const total = run.passed + run.failed + run.skipped;
  const passPct = total > 0 ? Math.round((run.passed / total) * 100) : 0;
  const failPct = total > 0 ? Math.round((run.failed / total) * 100) : 0;
  const skipPct = Math.max(0, 100 - passPct - failPct);

  const q = query.trim().toLowerCase();
  const filteredResults = results.filter((result) => {
    const matchQ = !q || `${result.title} ${result.suite}`.toLowerCase().includes(q);
    const matchS = statusFilter === 'all' || result.status === statusFilter;
    return matchQ && matchS;
  });
  const suiteGroups = [...new Set(filteredResults.map((result) => result.suite))].map((suiteName) => ({
    suiteName,
    items: filteredResults.filter((result) => result.suite === suiteName),
  }));
  const selected = results.find((result) => result.id === selectedId) ?? filteredResults[0] ?? results[0] ?? null;
  const canCancel = run.status === 'queued' || run.status === 'running';

  return (
    <AppShell pageTitle={`Run ${item.id}`}>
      <div className="mx-auto flex max-w-[1600px] flex-col gap-3">
        <section aria-label="Run summary header" className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-border bg-card p-4">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/test-runs" className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
                <ArrowLeft className="size-3.5" />
                <span>Test Runs</span>
              </Link>
              <span className="text-muted-foreground">/</span>
              <h1 className="text-lg font-semibold tracking-tight">{item.suite} · {item.id}</h1>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                item.status === 'Passed'
                  ? 'bg-success/15 text-success'
                  : item.status === 'Failed' || item.status === 'Partially failed'
                    ? 'bg-destructive/15 text-destructive'
                    : 'bg-warning/15 text-warning'
              }`}>
                <AlertTriangle className="size-3" />
                <span>{item.status}</span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><Server className="size-3.5" /> {item.environment}</span>
              <span className="inline-flex items-center gap-1"><Workflow className="size-3.5" /> {item.triggerType}</span>
              <span className="inline-flex items-center gap-1"><User className="size-3.5" /> {item.triggeredBy || '—'}</span>
              <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> Queued {formatDateTime(run.queuedAt)}</span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px]"><Timer className="size-3.5" /> {item.duration}</span>
            </div>
            <p className="text-xs text-muted-foreground">{run.name}</p>
            {run.error && <p className="text-xs text-destructive">{run.error}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {canCancel && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={cancelRun.isPending}
                onClick={() => cancelRun.mutate(run.id)}
              >
                <Ban className="size-3.5" />
                {cancelRun.isPending ? 'Cancelling…' : 'Cancel run'}
              </Button>
            )}
          </div>
        </section>

        <section aria-label="Run metrics" className="grid grid-cols-1 gap-3 lg:grid-cols-12">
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
                <span className="font-mono text-sm font-medium tabular-nums">{item.duration}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-card p-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Run progress</span>
              <span className="font-mono text-[11px] text-muted-foreground">
                {run.results.length} / {run.testCaseIds.length} test case selesai
              </span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
              {passPct > 0 && <div className="h-full bg-success" style={{ width: `${passPct}%` }} />}
              {failPct > 0 && <div className="h-full bg-destructive" style={{ width: `${failPct}%` }} />}
              {skipPct > 0 && <div className="h-full bg-muted-foreground/40" style={{ width: `${skipPct}%` }} />}
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground sm:grid-cols-4">
              <span>Status: <strong className="text-foreground">{run.status}</strong></span>
              <span>Type: <strong className="text-foreground">{run.type}</strong></span>
              <span>Started: <strong className="text-foreground">{run.startedAt ? formatDateTime(run.startedAt) : '—'}</strong></span>
              <span>Finished: <strong className="text-foreground">{run.finishedAt ? formatDateTime(run.finishedAt) : '—'}</strong></span>
            </div>
          </div>
        </section>

        <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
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
                  { id: 'all', label: `All (${results.length})`, cls: '' },
                  { id: 'Failed', label: `Failed (${results.filter((r) => r.status === 'Failed').length})`, cls: 'text-destructive' },
                  { id: 'Passed', label: `Passed (${results.filter((r) => r.status === 'Passed').length})`, cls: 'text-success' },
                  { id: 'Flaky', label: `Flaky (${results.filter((r) => r.status === 'Flaky').length})`, cls: 'text-warning' },
                  { id: 'Skipped', label: `Skipped (${results.filter((r) => r.status === 'Skipped').length})`, cls: 'text-muted-foreground' },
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
              {suiteGroups.length === 0 ? (
                <p className="p-4 text-center text-xs text-muted-foreground">
                  {results.length === 0 ? 'Belum ada hasil untuk run ini.' : 'Tidak ada hasil yang cocok dengan filter.'}
                </p>
              ) : (
                suiteGroups.map((group) => (
                  <div key={group.suiteName}>
                    <div className="flex items-center justify-between bg-muted/40 px-3 py-1.5 text-[11px] font-medium text-muted-foreground">
                      <span>{group.suiteName}</span>
                      <span className="font-mono">{group.items.length} cases</span>
                    </div>
                    <div className="divide-y divide-border">
                      {group.items.map((resultItem) => {
                        const active = selected?.id === resultItem.id;
                        return (
                          <button
                            key={resultItem.id}
                            type="button"
                            onClick={() => setSelectedId(resultItem.id)}
                            className={`flex w-full items-start justify-between gap-2 px-3 py-2.5 text-left transition-colors ${
                              active ? 'border-l-2 border-primary bg-primary/5' : 'hover:bg-muted/40'
                            }`}
                          >
                            <div className="flex min-w-0 items-start gap-2">
                              {resultItem.status === 'Failed' && <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />}
                              {resultItem.status === 'Passed' && <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />}
                              {resultItem.status === 'Flaky' && <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />}
                              {resultItem.status === 'Skipped' && <SkipForward className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
                              <div className="min-w-0">
                                <span className="block truncate text-xs font-medium">{resultItem.title}</span>
                                <span className="mt-0.5 inline-flex items-center gap-1.5">
                                  <span className={`rounded-sm px-1.5 py-0.5 text-[10px] font-medium ${
                                    resultItem.kind === 'UI' ? 'bg-primary/10 text-primary' : 'bg-success/15 text-success'
                                  }`}>
                                    {resultItem.kind}
                                  </span>
                                  {resultItem.note && (
                                    <span className={`truncate font-mono text-[11px] ${
                                      resultItem.status === 'Failed' ? 'text-destructive' : 'text-muted-foreground'
                                    }`}>
                                      {resultItem.note}
                                    </span>
                                  )}
                                </span>
                              </div>
                            </div>
                            <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{resultItem.duration}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>

          <section aria-label="Selected test result detail" className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card">
            {selected === null ? (
              <div className="grid flex-1 place-items-center p-6 text-center text-xs text-muted-foreground">
                Pilih test result di kiri untuk melihat detail.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-3.5">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <h2 className="truncate text-sm font-semibold">{selected.title}</h2>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      selected.status === 'Passed'
                        ? 'bg-success/15 text-success'
                        : selected.status === 'Failed'
                          ? 'bg-destructive/15 text-destructive'
                          : selected.status === 'Flaky'
                            ? 'bg-warning/15 text-warning'
                            : 'bg-muted text-muted-foreground'
                    }`}>
                      {selected.status === 'Passed' ? <CheckCircle2 className="size-3" /> : selected.status === 'Failed' ? <XCircle className="size-3" /> : <Hourglass className="size-3" />}
                      {selected.status}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">{selected.duration}</span>
                  </div>
                  {run.status === 'running' && <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />}
                </div>

                <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
                  <div className="grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-3">
                    <div className="rounded border border-border p-2.5">
                      <span className="block text-muted-foreground">Test case ID</span>
                      <span className="font-mono text-foreground">{selected.title.split(' · ')[0]}</span>
                    </div>
                    <div className="rounded border border-border p-2.5">
                      <span className="block text-muted-foreground">Suite</span>
                      <span className="text-foreground">{selected.suite}</span>
                    </div>
                    <div className="rounded border border-border p-2.5">
                      <span className="block text-muted-foreground">Kind</span>
                      <span className="text-foreground">{selected.kind}</span>
                    </div>
                  </div>

                  {selected.error ? (
                    <div className="flex flex-col gap-2 rounded border border-destructive/40 bg-destructive/10 p-3">
                      <span className="text-[11px] font-medium text-destructive">Error</span>
                      <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[11px] text-muted-foreground">{selected.error}</pre>
                    </div>
                  ) : (
                    <div className="rounded border border-border p-3 text-[11px] text-muted-foreground">
                      {selected.status === 'Skipped'
                        ? 'Test ini tidak dijalankan (skipped).'
                        : 'Tidak ada error yang dilaporkan untuk test ini.'}
                    </div>
                  )}

                  <div className="flex flex-col gap-2 rounded border border-border p-3">
                    <span className="text-[11px] font-medium">Artifacts</span>
                    {selected.artifacts.length === 0 ? (
                      <span className="text-[11px] text-muted-foreground">Belum ada artifact yang tersimpan untuk test ini.</span>
                    ) : (
                      <ul className="flex flex-col gap-2 font-mono text-[11px]">
                        {selected.artifacts.map((artifact, index) => {
                          const href = `${API_BASE_URL}/test-runs/${run.id}/results/${selected.id}/artifacts/${index}`;
                          const filename = artifact.split('/').at(-1) ?? artifact;
                          const isImage = /\.(png|jpe?g|webp|gif)$/i.test(filename);
                          return (
                            <li key={artifact} className="flex flex-col gap-1">
                              <a href={href} target="_blank" rel="noreferrer" className="truncate text-primary hover:underline">
                                {filename}
                              </a>
                              {isImage && (
                                <a href={href} target="_blank" rel="noreferrer">
                                  <img src={href} alt={`Screenshot ${filename}`} className="max-h-48 rounded border border-border" />
                                </a>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
