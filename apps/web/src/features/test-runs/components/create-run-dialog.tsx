import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { CheckSquare, FolderOpen, Play, RotateCcw, Search, Tag, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { CreateTestRunInput } from '@qa/shared';

export type RunMode = 'suite' | 'cases' | 'tag' | 'failed';

export type ScopeCase = { id: string; name: string; kind: 'UI' | 'API'; suite: string };
export type ScopeEnvironment = { id: string; name: string; url: string; hasBaseUrl: boolean };

const scopeOptions: { id: RunMode; label: string; Icon: typeof FolderOpen; iconClass?: string }[] = [
  { id: 'suite', label: 'Suite', Icon: FolderOpen, iconClass: 'text-primary' },
  { id: 'cases', label: 'Individual test cases', Icon: CheckSquare },
  { id: 'tag', label: 'By tag', Icon: Tag },
  { id: 'failed', label: 'Failed from last run', Icon: RotateCcw, iconClass: 'text-destructive' },
];

const browserOptions = ['Chromium', 'Firefox', 'WebKit'] as const;

export function CreateRunDialog({ open, onOpenChange, initialMode = 'suite', cases, environments, saving = false, error = null, onCreate }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMode?: RunMode;
  cases: ScopeCase[];
  environments: ScopeEnvironment[];
  saving?: boolean;
  error?: string | null;
  onCreate: (input: CreateTestRunInput) => Promise<void>;
}) {
  const [scope, setScope] = useState<RunMode>(initialMode);
  const [treeQuery, setTreeQuery] = useState('');
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set(cases.map((c) => c.id)));
  const [environmentId, setEnvironmentId] = useState(environments[0]?.id ?? '');
  const [browsers, setBrowsers] = useState<('Chromium' | 'Firefox' | 'WebKit')[]>(['Chromium']);
  const [apiTimeout, setApiTimeout] = useState(10000);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setScope(initialMode);
    setTreeQuery('');
    setCheckedIds(new Set(initialMode === 'cases' || initialMode === 'failed' ? [] : cases.map((c) => c.id)));
    setEnvironmentId((current) => (environments.some((env) => env.id === current) ? current : environments[0]?.id ?? ''));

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
  }, [open, initialMode, onOpenChange, cases, environments]);

  if (!open) return null;

  const isDark = Boolean(document.querySelector('.dark'));
  const close = () => onOpenChange(false);
  const selectedCases = cases.filter((c) => checkedIds.has(c.id));
  const uiCount = selectedCases.filter((c) => c.kind === 'UI').length;
  const apiCount = selectedCases.filter((c) => c.kind === 'API').length;
  const selectedEnvironment = environments.find((env) => env.id === environmentId);
  const canSubmit = selectedCases.length > 0 && Boolean(environmentId) && Boolean(selectedEnvironment?.hasBaseUrl);

  const q = treeQuery.trim().toLowerCase();
  const visibleCases = cases.filter((c) => !q || `${c.id} ${c.name} ${c.suite}`.toLowerCase().includes(q));
  const groupedSuites = [...new Set(visibleCases.map((c) => c.suite))]
    .map((suiteName) => ({ suiteName, items: visibleCases.filter((c) => c.suite === suiteName) }))
    .filter((group) => group.items.length > 0);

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
    if (!canSubmit) return;
    void onCreate({
      environmentId,
      testCaseIds: selectedCases.map((c) => c.id),
      trigger: 'Manual',
      browsers: uiCount > 0 ? (browsers.length ? browsers : ['Chromium']) : [],
      timeoutMs: apiTimeout,
    });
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
          className="flex w-full max-w-[640px] flex-col rounded-lg border border-border bg-popover text-popover-foreground shadow-2xl"
        >
          <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded bg-primary/10 text-primary">
                <Play className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 id="new-run-title" className="text-base font-semibold">New Run</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Pilih test scope, environment, dan konfigurasi eksekusi</p>
              </div>
            </div>
            <Button ref={closeButton} type="button" variant="ghost" size="icon-sm" aria-label="Close modal" onClick={close}>
              <X className="size-5" />
            </Button>
          </header>

          <form id="new-run-form" onSubmit={submit} className="flex flex-col gap-5 px-6 py-4 text-xs">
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
                      <input type="radio" name="runScope" value={id} checked={scope === id} onChange={() => setScope(id)} className="accent-primary" />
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
                <div className="max-h-64 divide-y divide-border overflow-y-auto">
                  {groupedSuites.length === 0 ? (
                    <p className="p-3 text-center text-[11px] text-muted-foreground">Tidak ada test case yang cocok.</p>
                  ) : (
                    groupedSuites.map(({ suiteName, items }) => (
                      <div key={suiteName} className="flex flex-col gap-1.5 p-2.5">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 font-medium">
                            <FolderOpen className="size-4 text-primary" aria-hidden="true" />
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
                    ))
                  )}
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-3 border-t border-border pt-4">
              <h3 className="text-sm font-semibold">2. Configuration</h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium">Environment</span>
                  <select
                    value={environmentId}
                    onChange={(e) => setEnvironmentId(e.target.value)}
                    className="h-8 rounded border border-input bg-background px-2.5 outline-none focus:border-primary"
                  >
                    {environments.length === 0 && <option value="">Belum ada environment</option>}
                    {environments.map((env) => (
                      <option key={env.id} value={env.id}>
                        {env.name} ({env.hasBaseUrl ? env.url : 'tanpa baseUrl'})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium">Timeout API (ms)</span>
                  <input
                    type="number"
                    min={1000}
                    max={600000}
                    step={1000}
                    value={apiTimeout}
                    onChange={(e) => setApiTimeout(Number(e.target.value))}
                    className="h-8 rounded border border-input bg-background px-2.5 outline-none focus:border-primary"
                  />
                </label>
              </div>

              {uiCount > 0 && (
                <div className="flex flex-col gap-2 rounded border border-primary/30 bg-primary/5 p-2.5">
                  <span className="text-[11px] font-medium text-primary">Browser ({uiCount} UI test dipilih)</span>
                  <div className="flex flex-wrap items-center gap-3">
                    {browserOptions.map((id) => (
                      <label key={id} className="inline-flex cursor-pointer items-center gap-1.5 text-[11px]">
                        <input
                          type="checkbox"
                          checked={browsers.includes(id)}
                          onChange={(e) => toggleBrowser(id, e.target.checked)}
                          className="size-3.5 rounded-sm accent-primary"
                        />
                        {id}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {selectedEnvironment && !selectedEnvironment.hasBaseUrl && (
                <p className="rounded border border-destructive/40 bg-destructive/10 p-2 text-[11px] text-destructive">
                  Environment {selectedEnvironment.name} belum memiliki variabel baseUrl. Tambahkan di halaman Environments.
                </p>
              )}

              {apiCount > 0 && (
                <p className="rounded border border-warning/40 bg-warning/10 p-2 text-[11px] text-warning">
                  {apiCount} test case API akan disimpan sebagai run queued; executor API steps di worker belum tersedia.
                </p>
              )}

              {error && (
                <p role="alert" className="rounded border border-destructive/40 bg-destructive/10 p-2 text-[11px] text-destructive">
                  {error}
                </p>
              )}
            </section>

            <footer className="flex items-center justify-between gap-3 border-t border-border pt-4">
              <span className="text-[11px] text-muted-foreground">
                Run akan dibuat dengan status queued.
              </span>
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={close}>Cancel</Button>
                <Button type="submit" size="sm" disabled={!canSubmit || saving}>
                  <Play className="size-3.5" />
                  {saving ? 'Creating…' : 'Create run'}
                </Button>
              </div>
            </footer>
          </form>
        </section>
      </div>
    </div>,
    document.body,
  );
}
