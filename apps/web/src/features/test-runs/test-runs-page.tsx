import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, Ban, Calendar, CheckCircle2, ChevronDown, Clock, Compass,
  Download, Eye, FolderOpen, GitCompareArrows, Globe, Hourglass, Languages,
  ListChecks, Loader2, MoreHorizontal, Play, Plus, RotateCcw, Search,
  StopCircle, Trash2, User, Webhook, Workflow, XCircle,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CreateRunDialog, type RunMode } from './components/create-run-dialog';
import { testRuns, type TestRunItem } from './test-runs-data';

const summaryCards = [
  { label: 'Running now', value: 2, Icon: Loader2, iconClass: 'bg-primary/10 text-primary', valueClass: 'text-primary', spin: true },
  { label: 'Queued', value: 3, Icon: Hourglass, iconClass: 'bg-muted text-muted-foreground', valueClass: '' },
  { label: 'Passed today', value: 42, Icon: CheckCircle2, iconClass: 'bg-success/15 text-success', valueClass: 'text-success' },
  { label: 'Failed today', value: 5, Icon: XCircle, iconClass: 'bg-destructive/15 text-destructive', valueClass: 'text-destructive' },
];

const typeBadgeClass: Record<TestRunItem['type'], string> = {
  Mixed: 'bg-secondary text-secondary-foreground',
  UI: 'bg-primary/10 text-primary',
  API: 'bg-success/15 text-success',
};

const envBadgeClass: Record<TestRunItem['environment'], string> = {
  Staging: 'bg-warning/15 text-warning',
  Production: 'bg-success/15 text-success',
  Development: 'bg-primary/10 text-primary',
  Local: 'bg-muted text-muted-foreground',
};

export function TestRunsPage() {
  const navigate = useNavigate();
  const [runs, setRuns] = useState<TestRunItem[]>(testRuns);
  const [createOpen, setCreateOpen] = useState(false);
  const [runMode, setRunMode] = useState<RunMode>('suite');
  const [query, setQuery] = useState('');
  const [live, setLive] = useState(true);
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('all');
  const [env, setEnv] = useState('all');
  const [suite, setSuite] = useState('all');
  const [browser, setBrowser] = useState('all');
  const [trigger, setTrigger] = useState('all');
  const [dateRange, setDateRange] = useState('24h');
  const [selected, setSelected] = useState<Set<string>>(() => new Set(['#R-2047', '#R-2046']));

  const openCreateRun = (mode: RunMode) => { setRunMode(mode); setCreateOpen(true); };

  const filtered = runs.filter((run) => {
    const q = query.trim().toLowerCase();
    const matchQuery = !q || [run.id, run.suite, run.branch, run.subtitle].some((v) => v.toLowerCase().includes(q));
    return (
      matchQuery &&
      (status === 'all' || run.status === status) &&
      (type === 'all' || run.type === type) &&
      (env === 'all' || run.environment === env) &&
      (suite === 'all' || run.suite === suite) &&
      (browser === 'all' || run.browsers.includes(browser as 'Chromium' | 'Firefox' | 'WebKit')) &&
      (trigger === 'all' || run.triggerType === trigger)
    );
  });

  const toggleRow = (id: string, checked: boolean) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (checked) next.add(id); else next.delete(id);
      return next;
    });

  const toggleAll = (checked: boolean) =>
    setSelected((cur) => {
      const next = new Set(cur);
      filtered.forEach(({ id }) => (checked ? next.add(id) : next.delete(id)));
      return next;
    });

  const clearFilters = () => {
    setQuery('');
    setStatus('all');
    setType('all');
    setEnv('all');
    setSuite('all');
    setBrowser('all');
    setTrigger('all');
    setDateRange('24h');
  };

  const openRun = (id: string) => navigate(`/test-runs/${id.replace('#', '')}`);

  return (
    <AppShell pageTitle="Test Runs">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-3">
        {/* Page Header */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight">Test Runs</h1>
            <Badge variant="secondary" className="font-mono">148</Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                aria-label="Search by run ID, suite, or branch"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by run ID, suite, or branch"
                className="h-8 pl-8 text-xs"
              />
            </div>

            <label className="inline-flex h-8 cursor-pointer select-none items-center gap-2 rounded-md border border-border bg-card px-2.5 text-xs font-medium">
              <span className={`size-2 rounded-full ${live ? 'animate-pulse bg-success' : 'bg-muted-foreground'}`} aria-hidden="true" />
              <span>Live</span>
              <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} className="sr-only" />
              <span className={`relative h-4 w-7 rounded-full transition-colors ${live ? 'bg-success' : 'bg-muted'}`}>
                <span className={`absolute left-0.5 top-0.5 size-3 rounded-full bg-white transition-transform ${live ? 'translate-x-3' : ''}`} />
              </span>
            </label>

            <div className="inline-flex items-center">
              <Button className="rounded-r-none pr-2.5" size="sm" onClick={() => openCreateRun('suite')}>
                <Plus className="size-4" />
                <span>New Run</span>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button size="sm" aria-label="New run options" className="rounded-l-none border-l border-primary-foreground/20 px-1.5" />}>
                  <ChevronDown className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => openCreateRun('suite')}><FolderOpen />Run Suite</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => openCreateRun('cases')}><ListChecks />Run Test Cases</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => openCreateRun('failed')} className="text-destructive"><RotateCcw />Re-run Failed</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Summary Strip (4 Compact Cards) */}
        <section aria-label="Test run summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {summaryCards.map(({ label, value, Icon, iconClass, valueClass, spin }) => (
            <div key={label} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2.5">
              <div>
                <span className="block text-[11px] font-medium text-muted-foreground">{label}</span>
                <span className={`mt-0.5 block text-xl font-semibold tabular-nums ${valueClass}`}>{value}</span>
              </div>
              <span className={`grid size-8 place-items-center rounded ${iconClass}`}>
                <Icon className={`size-4 ${spin ? 'animate-spin' : ''}`} aria-hidden="true" />
              </span>
            </div>
          ))}
        </section>

        {/* Filter Bar */}
        <section aria-label="Filter test runs" className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-card p-2 text-[11px]">
          <FilterSelect label="Status" value={status} onChange={setStatus} options={[
            ['all', 'All'], ['Running', 'Running'], ['Queued', 'Queued'], ['Passed', 'Passed'],
            ['Failed', 'Failed'], ['Partially failed', 'Partially failed'], ['Cancelled', 'Cancelled'],
          ]} />
          <FilterSelect label="Type" value={type} onChange={setType} options={[['all', 'All'], ['UI', 'UI'], ['API', 'API'], ['Mixed', 'Mixed']]} />
          <FilterSelect label="Env" value={env} onChange={setEnv} options={[['all', 'All'], ['Staging', 'Staging'], ['Production', 'Production'], ['Development', 'Development'], ['Local', 'Local']]} />
          <FilterSelect label="Suite" value={suite} onChange={setSuite} options={[
            ['all', 'All'], ['Core E-Commerce', 'Core E-Commerce'], ['Auth & Onboarding', 'Auth & Onboarding'],
            ['API Contracts', 'API Contracts'], ['Visual Regression', 'Visual Regression'],
          ]} />
          <FilterSelect label="Browser" value={browser} onChange={setBrowser} options={[['all', 'All'], ['Chromium', 'Chromium'], ['Firefox', 'Firefox'], ['WebKit', 'WebKit']]} />
          <FilterSelect label="Trigger" value={trigger} onChange={setTrigger} options={[['all', 'All'], ['Manual', 'Manual'], ['Schedule', 'Schedule'], ['CI/CD', 'CI/CD'], ['API', 'API']]} />
          <label className="inline-flex h-7 items-center gap-1 rounded border border-border bg-muted/40 px-2">
            <Calendar className="size-3 text-muted-foreground" aria-hidden="true" />
            <select aria-label="Date range" value={dateRange} onChange={(e) => setDateRange(e.target.value)} className="cursor-pointer bg-transparent font-medium outline-none">
              <option value="24h">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
          </label>
          <button type="button" onClick={clearFilters} className="rounded px-2 py-1 font-medium text-primary hover:bg-primary/10">
            Clear filters
          </button>
        </section>

        {/* Bulk Action Bar */}
        {selected.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
            <div className="flex items-center gap-2">
              <Badge>{selected.size}</Badge>
              <span className="text-xs font-medium">{selected.size} selected</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button size="sm" variant="outline" className="h-7 border-primary/40 text-xs text-primary" onClick={() => openRun('#R-2047')}>
                <GitCompareArrows className="size-3.5" />
                Compare runs ({selected.size})
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-xs">
                <Download className="size-3.5" />
                Export
              </Button>
              <Button size="sm" variant="destructive" className="h-7 text-xs">
                <Trash2 className="size-3.5" />
                Delete
              </Button>
            </div>
          </div>
        )}

        {/* Runs Table */}
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-9">
                  <Checkbox
                    aria-label="Select all test runs"
                    checked={filtered.length > 0 && filtered.every(({ id }) => selected.has(id))}
                    onCheckedChange={(c) => toggleAll(c === true)}
                  />
                </TableHead>
                <TableHead>Run ID</TableHead>
                <TableHead className="min-w-[180px]">Name / Suite</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Result</TableHead>
                <TableHead>P / F / S</TableHead>
                <TableHead>Env</TableHead>
                <TableHead>Browsers</TableHead>
                <TableHead>Triggered by</TableHead>
                <TableHead>Started / Duration</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={12} className="py-10 text-center text-sm text-muted-foreground">
                    No test runs match the active filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((run) => {
                  const total = run.passed + run.failed + run.skipped;
                  const pPct = total ? (run.passed / total) * 100 : 0;
                  const fPct = total ? (run.failed / total) * 100 : 0;
                  const sPct = total ? (run.skipped / total) * 100 : 0;
                  return (
                    <TableRow
                      key={run.id}
                      className={run.status === 'Running' ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-muted/40'}
                    >
                      <TableCell>
                        <Checkbox
                          aria-label={`Select ${run.id}`}
                          checked={selected.has(run.id)}
                          onCheckedChange={(c) => toggleRow(run.id, c === true)}
                        />
                      </TableCell>
                      <TableCell className={`font-mono text-xs ${run.status === 'Running' ? 'font-medium text-primary' : 'text-muted-foreground'}`}>
                        <button type="button" onClick={() => openRun(run.id)} className="hover:underline">{run.id}</button>
                      </TableCell>
                      <TableCell>
                        <button type="button" onClick={() => openRun(run.id)} className="block text-left text-sm font-semibold hover:text-primary">
                          {run.suite}
                        </button>
                        <span className="block font-mono text-[11px] text-muted-foreground">{run.subtitle}</span>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-medium ${typeBadgeClass[run.type]}`}>
                          {run.type}
                        </span>
                      </TableCell>
                      <TableCell>
                        <RunStatusCell run={run} />
                      </TableCell>
                      <TableCell>
                        <div className="flex h-2 w-20 overflow-hidden rounded-full bg-muted" aria-label={`${run.passed} passed, ${run.failed} failed, ${run.skipped} skipped`}>
                          {pPct > 0 && <div className="h-full bg-success" style={{ width: `${pPct}%` }} />}
                          {fPct > 0 && <div className="h-full bg-destructive" style={{ width: `${fPct}%` }} />}
                          {sPct > 0 && <div className="h-full bg-muted-foreground/40" style={{ width: `${sPct}%` }} />}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        <span className="text-success">{run.passed}</span>
                        <span className="text-muted-foreground">/</span>
                        <span className={run.failed > 0 ? 'text-destructive' : 'text-muted-foreground'}>{run.failed}</span>
                        <span className="text-muted-foreground">/</span>
                        <span className="text-muted-foreground">{run.skipped}</span>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-medium ${envBadgeClass[run.environment]}`}>
                          {run.environment}
                        </span>
                      </TableCell>
                      <TableCell>
                        {run.browsers.length === 0 ? (
                          <span className="font-mono text-xs text-muted-foreground">N/A</span>
                        ) : (
                          <div className="inline-flex items-center gap-1" title={run.browsers.join(', ')}>
                            {run.browsers.includes('Chromium') && <Globe className="size-3.5 text-primary" aria-hidden="true" />}
                            {run.browsers.includes('Firefox') && <Languages className="size-3.5 text-warning" aria-hidden="true" />}
                            {run.browsers.includes('WebKit') && <Compass className="size-3.5 text-muted-foreground" aria-hidden="true" />}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 text-xs">
                          <TriggerIcon type={run.triggerType} />
                          <span>{run.triggeredBy}</span>
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="block text-xs">{run.startedAt}</span>
                        <span className={`block font-mono text-[11px] tabular-nums ${run.status === 'Running' ? 'text-primary' : 'text-muted-foreground'}`}>
                          {run.duration}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-0.5">
                          <button type="button" aria-label={`View ${run.id}`} onClick={() => openRun(run.id)} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
                            <Eye className="size-4" />
                          </button>
                          {(run.status === 'Running' || run.status === 'Queued') ? (
                            <button type="button" aria-label={`Cancel ${run.id}`} className="rounded p-1 text-destructive hover:bg-destructive/10">
                              <StopCircle className="size-4" />
                            </button>
                          ) : (run.status === 'Failed' || run.status === 'Partially failed') ? (
                            <button type="button" aria-label={`Re-run failed for ${run.id}`} className="rounded p-1 text-destructive hover:bg-destructive/10">
                              <RotateCcw className="size-4" />
                            </button>
                          ) : (
                            <button type="button" aria-label={`Re-run ${run.id}`} className="rounded p-1 text-muted-foreground hover:bg-muted">
                              <Play className="size-4" />
                            </button>
                          )}
                          <button type="button" aria-label={`More actions for ${run.id}`} className="rounded p-1 text-muted-foreground hover:bg-muted">
                            <MoreHorizontal className="size-4" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <CreateRunDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        initialMode={runMode}
        onCreate={(run) => setRuns((cur) => [run, ...cur])}
      />
    </AppShell>
  );
}

function FilterSelect({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: [string, string][];
}) {
  return (
    <label className="inline-flex h-7 items-center gap-1 rounded border border-border bg-muted/40 px-2">
      <span className="text-muted-foreground">{label}:</span>
      <select aria-label={`Filter by ${label}`} value={value} onChange={(e) => onChange(e.target.value)} className="cursor-pointer bg-transparent font-medium outline-none">
        {options.map(([val, text]) => <option key={val} value={val}>{text}</option>)}
      </select>
    </label>
  );
}

function RunStatusCell({ run }: { run: TestRunItem }) {
  if (run.status === 'Running') {
    const pct = run.progressTotal ? Math.round(((run.progressCurrent ?? 0) / run.progressTotal) * 100) : 28;
    return (
      <div className="flex min-w-[112px] flex-col gap-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary">
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          <span>Running · {run.progressCurrent}/{run.progressTotal}</span>
        </span>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  }
  if (run.status === 'Failed') {
    return <span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2 py-0.5 text-[11px] font-medium text-destructive"><XCircle className="size-3" />Failed</span>;
  }
  if (run.status === 'Passed') {
    return <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-medium text-success"><CheckCircle2 className="size-3" />Passed</span>;
  }
  if (run.status === 'Partially failed') {
    return <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-medium text-warning"><AlertTriangle className="size-3" />Partially failed</span>;
  }
  if (run.status === 'Queued') {
    return <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"><Hourglass className="size-3" />Queued</span>;
  }
  return <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"><Ban className="size-3" />Cancelled</span>;
}

function TriggerIcon({ type }: { type: TestRunItem['triggerType'] }) {
  if (type === 'CI/CD') return <Workflow className="size-3.5 text-primary" aria-hidden="true" />;
  if (type === 'Manual') return <User className="size-3.5 text-muted-foreground" aria-hidden="true" />;
  if (type === 'Schedule') return <Clock className="size-3.5 text-muted-foreground" aria-hidden="true" />;
  return <Webhook className="size-3.5 text-muted-foreground" aria-hidden="true" />;
}
