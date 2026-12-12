import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CirclePlus, Plus, Play, Webhook, Globe } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { useTestSuites } from '@/features/test-suites/test-suites-api';
import { CaseFiltersBar, filterCase, initialCaseFilters, type CaseFilters, type ViewMode } from './components/case-filters';
import { CaseTable } from './components/case-table';
import { CreateCaseDialog } from './components/create-case-dialog';
import { toCaseItem, type CaseItem } from './test-cases-data';
import { useDeleteTestCase, useTestCases } from './test-cases-api';

export function TestCasesPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<CaseFilters>(initialCaseFilters);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [view, setView] = useState<ViewMode>('table');
  const [savedView, setSavedView] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [createType, setCreateType] = useState<CaseItem['type'] | null>(null);
  const { data: apiTestCases = [], isLoading, isError, error, refetch } = useTestCases();
  const { data: suites = [] } = useTestSuites();
  const deleteTestCase = useDeleteTestCase();

  const suiteNames = new Map(suites.map((suite) => [suite.id, suite.name]));
  const cases = apiTestCases.map((testCase) =>
    toCaseItem(testCase, testCase.suiteId ? suiteNames.get(testCase.suiteId) : undefined),
  );
  const suiteOptions = [...new Set(cases.map(({ suite }) => suite))];
  const tagOptions = [...new Set(cases.flatMap(({ tags }) => tags))];
  const ownerOptions = [...new Set(cases.map(({ owner }) => owner))];

  const openCreate = (type: CaseItem['type'] | null) => { setCreateType(type); setCreateOpen(true); };
  const openEdit = (item: CaseItem) => navigate(`/test-cases/new?type=${item.type}&edit=${item.id}`);
  const filtered = cases.filter((item) => filterCase(item, filters));
  const toggleCase = (id: string, checked: boolean) => setSelected((current) => {
    const next = new Set(current);
    if (checked) next.add(id); else next.delete(id);
    return next;
  });
  const toggleAll = (checked: boolean) => setSelected((current) => {
    const next = new Set(current);
    filtered.forEach(({ id }) => checked ? next.add(id) : next.delete(id));
    return next;
  });
  const deleteOne = async (item: CaseItem) => {
    if (!window.confirm(`Hapus test case ${item.key}?`)) return;
    await deleteTestCase.mutateAsync(item.id);
    setSelected((current) => { const next = new Set(current); next.delete(item.id); return next; });
  };
  const deleteSelected = async () => {
    const items = cases.filter(({ id }) => selected.has(id));
    if (!items.length || !window.confirm(`Hapus ${items.length} test case terpilih?`)) return;
    for (const item of items) {
      await deleteTestCase.mutateAsync(item.id);
    }
    setSelected(new Set());
  };
  const clearFilters = () => { setFilters(initialCaseFilters); setSavedView('all'); };
  const chooseSavedView = (value: string) => {
    setSavedView(value);
    if (value === 'failing') setFilters({ ...initialCaseFilters, result: 'Failed' });
    else if (value === 'critical') setFilters({ ...initialCaseFilters, priority: 'Critical' });
    else if (value === 'flaky') setFilters({ ...initialCaseFilters, result: 'Flaky' });
    else setFilters(initialCaseFilters);
  };

  return <AppShell pageTitle="Test Cases"><div className="mx-auto flex max-w-[1600px] flex-col gap-3"><header className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><h1 className="text-xl font-semibold tracking-tight">Test Cases</h1><Badge variant="secondary" className="font-mono">{cases.length}</Badge></div><div className="flex flex-wrap items-center gap-2"><Button variant="outline" size="sm" disabled={!selected.size}><Play data-icon="inline-start"/>Run Selected</Button><Button className="gap-2" onClick={() => openCreate(null)}><Plus/>New Test Case</Button></div></header>
    {deleteTestCase.isError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">Gagal menghapus test case: {deleteTestCase.error.message}</p>}
    <CaseFiltersBar filters={filters} view={view} savedView={savedView} suites={suiteOptions} tags={tagOptions} owners={ownerOptions} onChange={(next) => { setFilters(next); setSavedView('all'); }} onClear={clearFilters} onSavedView={chooseSavedView} onViewChange={setView}/>
    {selected.size > 0 && <section aria-label="Bulk actions" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2"><div className="flex items-center gap-2"><Badge>{selected.size}</Badge><span className="text-xs">{selected.size} selected</span></div><div className="flex flex-wrap gap-1"><Button size="sm" variant="outline" disabled><Play data-icon="inline-start"/>Run</Button><Button size="sm" variant="outline" disabled>Move to Suite</Button><Button size="sm" variant="outline" disabled>Add Tag</Button><Button size="sm" variant="outline" disabled>Change Status</Button><Button size="sm" variant="destructive" onClick={() => void deleteSelected()} disabled={deleteTestCase.isPending}><span>Delete</span></Button></div></section>}
    {isLoading ? <div className="flex flex-col gap-2"><Skeleton className="h-12 w-full"/><Skeleton className="h-12 w-full"/><Skeleton className="h-12 w-full"/></div> : isError ? <section role="alert" className="flex flex-col items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"><span>Gagal memuat test case: {error.message}</span><Button size="sm" variant="outline" onClick={() => void refetch()}>Coba lagi</Button></section> : !filtered.length ? <EmptyState hasCases={cases.length > 0} onClear={clearFilters} onCreate={openCreate}/> : view === 'table' ? <CaseTable items={filtered} selected={selected} onToggle={toggleCase} onToggleAll={toggleAll} onEdit={openEdit} onDelete={(item) => void deleteOne(item)}/> : <GroupedCases items={filtered} selected={selected} onToggle={toggleCase}/>}
    <CreateCaseDialog open={createOpen} onOpenChange={setCreateOpen} initialType={createType}/>
    <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>Showing {filtered.length} of {cases.length} test cases</span><div className="flex items-center gap-1"><Button variant="outline" size="icon-xs" aria-label="Previous page" disabled>‹</Button><Button size="icon-xs" aria-current="page">1</Button><Button variant="outline" size="icon-xs" aria-label="Next page" disabled>›</Button></div></footer>
  </div></AppShell>;
}

function GroupedCases({ items, selected, onToggle }: { items: CaseItem[]; selected: Set<string>; onToggle: (id: string, checked: boolean) => void }) {
  const suites = [...new Set(items.map(({ suite }) => suite))];
  return <section className="flex flex-col gap-3">{suites.map((suite) => {
    const rows = items.filter((item) => item.suite === suite);
    return <section key={suite} className="overflow-hidden rounded-lg border bg-card"><header className="flex items-center justify-between border-b bg-muted/40 px-3 py-2"><div className="flex items-center gap-2"><CirclePlus className="size-4 text-primary"/><strong className="text-sm">{suite}</strong><Badge variant="secondary">{rows.length}</Badge></div><code className="text-xs text-muted-foreground">{rows.map(({ key }) => key).join(', ')}</code></header><div className="divide-y">{rows.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2"><div className="flex min-w-0 items-center gap-2"><Checkbox aria-label={`Select ${item.key}`} checked={selected.has(item.id)} onCheckedChange={(checked) => onToggle(item.id, checked === true)}/><code className="text-xs text-muted-foreground">{item.key}</code><span className="truncate text-sm">{item.name}</span></div><span className="text-xs text-muted-foreground">{item.result}</span></div>)}</div></section>;
  })}</section>;
}


function EmptyState({ hasCases, onClear, onCreate }: { hasCases: boolean; onClear: () => void; onCreate: (type: CaseItem['type']) => void }) {
  return <section className="flex flex-col items-center gap-4 rounded-lg border bg-card px-6 py-12 text-center"><div className="grid size-16 place-items-center rounded-full bg-muted text-primary"><CirclePlus className="size-8"/></div><div><h2 className="font-semibold">{hasCases ? 'No test cases match the filters' : 'No test cases yet'}</h2><p className="mt-1 max-w-md text-sm text-muted-foreground">{hasCases ? 'Clear the active filters to view existing cases.' : 'Create your first UI or API test case.'}</p></div><div className="flex gap-2"><Button onClick={() => onCreate('UI')}><Globe data-icon="inline-start"/>Create UI Test</Button><Button variant="outline" onClick={() => onCreate('API')}><Webhook data-icon="inline-start"/>Create API Test</Button>{hasCases && <Button variant="ghost" onClick={onClear}>Clear filters</Button>}</div></section>;
}
