import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { CheckSquare, FolderOpen, Play, RotateCcw, Search, Tag, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { TestRunItem } from '../test-runs-data';

export type RunMode = 'suite' | 'cases' | 'tag' | 'failed';

type ScopeCase = { id: string; name: string; kind: 'UI' | 'API'; suite: string };

const scopeCases: ScopeCase[] = [
  { id: 'TC-1024', name: 'Checkout with saved Visa & 3DS', kind: 'UI', suite: 'Core E-Commerce' },
  { id: 'TC-1028', name: 'Guest checkout address autocomplete', kind: 'UI', suite: 'Core E-Commerce' },
  { id: 'TC-1025', name: 'POST /v2/cart/apply-promo', kind: 'API', suite: 'API Contracts' },
  { id: 'TC-1027', name: 'Stripe webhook signature verify', kind: 'API', suite: 'API Contracts' },
];

const scopeOptions: { id: RunMode; label: string; Icon: typeof FolderOpen; iconClass?: string }[] = [
  { id: 'suite', label: 'Suite', Icon: FolderOpen, iconClass: 'text-primary' },
  { id: 'cases', label: 'Individual test cases', Icon: CheckSquare },
  { id: 'tag', label: 'By tag', Icon: Tag },
  { id: 'failed', label: 'Failed from last run', Icon: RotateCcw, iconClass: 'text-destructive' },
];

export function CreateRunDialog({ open, onOpenChange, initialMode = 'suite', onCreate }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMode?: RunMode;
  onCreate: (run: TestRunItem) => void;
}) {
  const [scope, setScope] = useState<RunMode>(initialMode);
  const [treeQuery, setTreeQuery] = useState('');
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set(scopeCases.map((c) => c.id)));
  const [overrideSettings, setOverrideSettings] = useState(true);
  const [environment, setEnvironment] = useState<TestRunItem['environment']>('Staging');
  const [dataSet, setDataSet] = useState('Default Staging Seed');
  const [browsers, setBrowsers] = useState<('Chromium' | 'Firefox' | 'WebKit')[]>(['Chromium', 'Firefox']);
  const [headed, setHeaded] = useState<'headless' | 'headed'>('headless');
  const [viewport, setViewport] = useState('1440 x 900');
  const [apiTimeout, setApiTimeout] = useState(10000);
  const [validateSsl, setValidateSsl] = useState(true);
  const [workers, setWorkers] = useState(4);
  const [retries, setRetries] = useState(2);
  const [schedule, setSchedule] = useState<'now' | 'later' | 'recurring'>('now');
  const [scheduleDate, setScheduleDate] = useState('2026-12-12');
  const [scheduleTime, setScheduleTime] = useState('02:00');
  const [cron, setCron] = useState('0 2 * * *');
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setScope(initialMode);
    setTreeQuery('');
    setCheckedIds(new Set(initialMode === 'failed' ? ['TC-1024'] : scopeCases.map((c) => c.id)));

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onOpenChange(false); };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      previouslyFocused?.focus();
    };
  }, [open, initialMode, onOpenChange]);

  if (!open) return null;

  const isDark = Boolean(document.querySelector('.dark'));
  const close = () => onOpenChange(false);

  const selectedCases = scopeCases.filter((c) => checkedIds.has(c.id));
  const uiCount = selectedCases.filter((c) => c.kind === 'UI').length;
  const apiCount = selectedCases.filter((c) => c.kind === 'API').length;

  const q = treeQuery.trim().toLowerCase();
  const visibleCases = scopeCases.filter((c) => !q || `${c.id} ${c.name} ${c.suite}`.toLowerCase().includes(q));
  const groupedSuites = ['Core E-Commerce', 'API Contracts']
    .map((suiteName) => ({ suiteName, items: visibleCases.filter((c) => c.suite === suiteName) }))
    .filter((g) => g.items.length > 0);

  const toggleCase = (id: string, checked: boolean) =>
    setCheckedIds((cur) => {
      const next = new Set(cur);
      if (checked) next.add(id); else next.delete(id);
      return next;
    });

  const toggleBrowser = (id: 'Chromium' | 'Firefox' | 'WebKit', checked: boolean) =>
    setBrowsers((cur) => (checked ? [...cur, id] : cur.filter((b) => b !== id)));

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (selectedCases.length === 0) return;
    const runType: TestRunItem['type'] = uiCount > 0 && apiCount > 0 ? 'Mixed' : apiCount > 0 ? 'API' : 'UI';
    const suiteLabel = uiCount > 0 && apiCount > 0 ? 'Core E-Commerce' : selectedCases[0].suite;
    const isScheduled = schedule !== 'now';

    onCreate({
      id: `#R-${Math.floor(2049 + Math.random() * 500)}`,
      suite: suiteLabel,
      subtitle: schedule === 'recurring' ? `Cron · ${cron}` : schedule === 'later' ? `${scheduleDate} ${scheduleTime}` : `main · ${selectedCases.length} cases`,
      branch: 'main',
      type: runType,
      status: isScheduled ? 'Queued' : 'Running',
      progressCurrent: isScheduled ? undefined : 1,
      progressTotal: isScheduled ? undefined : selectedCases.length,
      passed: 0,
      failed: 0,
      skipped: 0,
      environment,
      browsers: uiCount > 0 ? (browsers.length ? browsers : ['Chromium']) : [],
      triggerType: schedule === 'recurring' ? 'Schedule' : 'Manual',
      triggeredBy: schedule === 'recurring' ? 'Scheduled' : 'Sarah Kim',
      startedAt: 'Just now',
      duration: isScheduled ? '—' : '1s…',
    });
    close();
  };

  return createPortal(
    <div className={isDark ? 'dark' : ''}>
      <div
        className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 px-4 py-6 backdrop-blur-[1px]"
        onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-run-title"
          aria-describedby="new-run-subtitle"
          className="flex w-full max-w-[640px] flex-col rounded-lg border border-border bg-popover text-popover-foreground shadow-2xl"
        >
          {/* Header */}
          <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded bg-primary/10 text-primary">
                <Play className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 id="new-run-title" className="text-base font-semibold">New Run</h2>
                <p id="new-run-subtitle" className="mt-0.5 text-xs text-muted-foreground">
                  Select test scope, configure execution, and schedule
                </p>
              </div>
            </div>
            <Button ref={closeButton} type="button" variant="ghost" size="icon-sm" aria-label="Close modal" onClick={close}>
              <X className="size-5" />
            </Button>
          </header>

          {/* Stepper Bar */}
          <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-6 py-2 text-[11px] font-medium">
            <div className="flex items-center gap-2">
              <span className="grid size-5 place-items-center rounded-full bg-primary font-mono text-primary-foreground">1</span>
              <span>Select scope</span>
            </div>
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
            <div className="flex items-center gap-2">
              <span className="grid size-5 place-items-center rounded-full bg-primary/15 font-mono text-primary">2</span>
              <span>Configuration</span>
            </div>
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
            <div className="flex items-center gap-2">
              <span className="grid size-5 place-items-center rounded-full bg-primary/15 font-mono text-primary">3</span>
              <span>Schedule</span>
            </div>
          </div>

          <form id="new-run-form" onSubmit={submit} className="flex flex-col gap-5 px-6 py-4 text-xs">
            {/* 1. Select Scope */}
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">1. Select scope</h3>
                <span className="font-mono text-[11px] text-primary">
                  {selectedCases.length} selected ({uiCount} UI, {apiCount} API)
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {scopeOptions.map(({ id, label, Icon, iconClass }) => (
                  <label
                    key={id}
                    className={`flex cursor-pointer flex-col gap-1 rounded border p-2 transition-colors ${
                      scope === id ? 'border-primary bg-primary/5' : 'border-border bg-muted/30 hover:border-primary/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon className={`size-4 ${iconClass ?? 'text-muted-foreground'}`} aria-hidden="true" />
                      <input
                        type="radio"
                        name="runScope"
                        value={id}
                        checked={scope === id}
                        onChange={() => setScope(id)}
                        className="accent-primary"
                      />
                    </div>
                    <span className="text-[11px] font-medium">{label}</span>
                  </label>
                ))}
              </div>

              <div className="overflow-hidden rounded border border-border bg-muted/30">
                <div className="flex items-center gap-1.5 border-b border-border bg-card px-2.5 py-1.5">
                  <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <input
                    aria-label="Search suites or test cases"
                    value={treeQuery}
                    onChange={(e) => setTreeQuery(e.target.value)}
                    placeholder="Search suites or test cases..."
                    className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
                  />
                </div>
                <div className="divide-y divide-border">
                  {groupedSuites.map(({ suiteName, items }) => (
                    <div key={suiteName} className="flex flex-col gap-1.5 p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-medium">
                          <FolderOpen className={`size-4 ${suiteName === 'API Contracts' ? 'text-success' : 'text-primary'}`} aria-hidden="true" />
                          <span>{suiteName}</span>
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">{items.length} cases</span>
                      </div>
                      <div className="flex flex-col gap-1 pl-5">
                        {items.map((item) => (
                          <label key={item.id} className="flex cursor-pointer items-center justify-between gap-2 py-0.5">
                            <span className="flex min-w-0 items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checkedIds.has(item.id)}
                                onChange={(e) => toggleCase(item.id, e.target.checked)}
                                className="size-3.5 rounded-sm accent-primary"
                              />
                              <span className="font-mono text-[11px] text-muted-foreground">{item.id}</span>
                              <span className="truncate">{item.name}</span>
                            </span>
                            <span className={`shrink-0 rounded-sm px-1.5 py-0.5 text-[10px] font-medium ${
                              item.kind === 'UI' ? 'bg-primary/10 text-primary' : 'bg-success/15 text-success'
                            }`}>
                              {item.kind}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 2. Configuration */}
            <section className="flex flex-col gap-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">2. Configuration</h3>
                <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-muted-foreground">
                  <span>Override suite settings</span>
                  <input
                    type="checkbox"
                    checked={overrideSettings}
                    onChange={(e) => setOverrideSettings(e.target.checked)}
                    className="size-3.5 rounded-sm accent-primary"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium">Environment</span>
                  <select
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value as TestRunItem['environment'])}
                    className="h-8 rounded border border-input bg-background px-2.5 outline-none focus:border-primary"
                  >
                    <option value="Staging">Staging (staging.acme.shop)</option>
                    <option value="Production">Production (acme.shop)</option>
                    <option value="Development">Development (dev.acme.shop)</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium">Data set</span>
                  <select
                    value={dataSet}
                    onChange={(e) => setDataSet(e.target.value)}
                    className="h-8 rounded border border-input bg-background px-2.5 outline-none focus:border-primary"
                  >
                    <option>Default Staging Seed</option>
                    <option>EU VAT Promo Matrix (CSV)</option>
                    <option>None</option>
                  </select>
                </label>
              </div>

              {uiCount > 0 && (
                <div className="flex flex-col gap-2 rounded border border-primary/30 bg-primary/5 p-2.5">
                  <span className="text-[11px] font-medium text-primary">UI Execution ({uiCount} UI tests selected)</span>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 text-[11px]">
                      {(['Chromium', 'Firefox', 'WebKit'] as const).map((b) => (
                        <label key={b} className="inline-flex cursor-pointer items-center gap-1">
                          <input
                            type="checkbox"
                            checked={browsers.includes(b)}
                            onChange={(e) => toggleBrowser(b, e.target.checked)}
                            className="size-3.5 rounded-sm accent-primary"
                          />
                          <span>{b}</span>
                        </label>
                      ))}
                    </div>

                    <div className="inline-flex rounded border border-border bg-card p-0.5 text-[11px]">
                      {(['headless', 'headed'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setHeaded(mode)}
                          className={`rounded-sm px-2 py-0.5 capitalize ${headed === mode ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>

                    <select
                      aria-label="Viewport"
                      value={viewport}
                      onChange={(e) => setViewport(e.target.value)}
                      className="h-7 rounded border border-border bg-card px-2 font-mono text-[11px]"
                    >
                      <option>1440 x 900</option>
                      <option>1280 x 800</option>
                      <option>390 x 844</option>
                    </select>
                  </div>
                </div>
              )}

              {apiCount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-success/30 bg-success/10 p-2.5">
                  <span className="text-[11px] font-medium text-success">API Execution ({apiCount} API tests selected)</span>
                  <div className="flex items-center gap-3 text-[11px]">
                    <label className="flex items-center gap-1.5">
                      <span>Timeout (ms):</span>
                      <input
                        type="number"
                        value={apiTimeout}
                        onChange={(e) => setApiTimeout(Number(e.target.value))}
                        className="h-7 w-20 rounded border border-border bg-card px-2 font-mono"
                      />
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={validateSsl}
                        onChange={(e) => setValidateSsl(e.target.checked)}
                        className="size-3.5 rounded-sm accent-success"
                      />
                      <span>Validate SSL</span>
                    </label>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <label htmlFor="workers-slider" className="font-medium">Parallel workers</label>
                    <span className="font-mono text-primary">{workers}</span>
                  </div>
                  <input
                    id="workers-slider"
                    type="range"
                    min={1}
                    max={16}
                    value={workers}
                    onChange={(e) => setWorkers(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium">Retries on failure</span>
                  <div className="inline-flex items-center rounded border border-border bg-muted/40">
                    <button type="button" aria-label="Decrease retries" onClick={() => setRetries((r) => Math.max(0, r - 1))} className="px-2.5 py-1 font-mono hover:bg-muted">-</button>
                    <span className="border-x border-border px-3 py-1 font-mono tabular-nums">{retries}</span>
                    <button type="button" aria-label="Increase retries" onClick={() => setRetries((r) => Math.min(5, r + 1))} className="px-2.5 py-1 font-mono hover:bg-muted">+</button>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Schedule */}
            <section className="flex flex-col gap-2 border-t border-border pt-4">
              <h3 className="text-sm font-semibold">3. Schedule</h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {([
                  { id: 'now', label: 'Run now' },
                  { id: 'later', label: 'Run later' },
                  { id: 'recurring', label: 'Recurring (cron)' },
                ] as const).map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center gap-2 rounded border px-2.5 py-2 text-[11px] font-medium ${
                      schedule === opt.id ? 'border-primary bg-primary/5' : 'border-border bg-muted/30'
                    }`}
                  >
                    <input
                      type="radio"
                      name="scheduleType"
                      value={opt.id}
                      checked={schedule === opt.id}
                      onChange={() => setSchedule(opt.id)}
                      className="accent-primary"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>

              {schedule === 'later' && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <input type="date" aria-label="Schedule date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} className="h-8 rounded border border-border bg-muted/40 px-2 font-mono text-[11px]" />
                  <input type="time" aria-label="Schedule time" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} className="h-8 rounded border border-border bg-muted/40 px-2 font-mono text-[11px]" />
                </div>
              )}

              {schedule === 'recurring' && (
                <div className="flex items-center gap-2 pt-1">
                  <input aria-label="Cron expression" value={cron} onChange={(e) => setCron(e.target.value)} className="h-8 w-36 rounded border border-border bg-muted/40 px-2 font-mono text-[11px]" />
                  <span className="text-muted-foreground">Every day at 02:00</span>
                </div>
              )}
            </section>
          </form>

          {/* Footer */}
          <footer className="flex flex-wrap items-center justify-between gap-3 rounded-b-lg border-t border-border bg-muted/30 px-6 py-3">
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">Est. ~2m 15s</span>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
              <Button type="submit" form="new-run-form" disabled={selectedCases.length === 0}>
                <Play className="size-4" />
                <span>Start Run</span>
              </Button>
            </div>
          </footer>
        </section>
      </div>
    </div>,
    document.body,
  );
}
