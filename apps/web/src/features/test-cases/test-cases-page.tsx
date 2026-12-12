import { useState } from 'react';
import { CirclePlus, Plus, Play, Webhook, Globe } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CaseFiltersBar, filterCase, initialCaseFilters, type CaseFilters, type ViewMode } from './components/case-filters';
import { CaseTable } from './components/case-table';
import { CreateCaseDialog } from './components/create-case-dialog';
import { caseSuites, testCases, type CaseItem } from './test-cases-data';

const initialSelection = new Set(['TC-1024', 'TC-1025']);
export function TestCasesPage() {
  const [filters, setFilters] = useState<CaseFilters>(initialCaseFilters);
  const [selected, setSelected] = useState(initialSelection);
  const [view, setView] = useState<ViewMode>('table');
  const [savedView, setSavedView] = useState('all');
  const [cases] = useState(testCases);
  const [createOpen, setCreateOpen] = useState(false);
  const [createType, setCreateType] = useState<CaseItem['type'] | null>(null);
  const openCreate = (type: CaseItem['type'] | null) => { setCreateType(type); setCreateOpen(true); };
  const filtered = savedView === 'empty' ? [] : cases.filter((item) => filterCase(item, filters));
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
  const clearFilters = () => { setFilters(initialCaseFilters); setSavedView('all'); };
  const chooseSavedView = (value: string) => {
    setSavedView(value);
    if (value === 'failing') setFilters({ ...initialCaseFilters, result: 'Failed' });
    else if (value === 'critical') setFilters({ ...initialCaseFilters, priority: 'Critical', suite: 'Core E-Commerce' });
    else if (value === 'flaky') setFilters({ ...initialCaseFilters, result: 'Flaky' });
    else setFilters(initialCaseFilters);
  };

  return <AppShell pageTitle="Test Cases"><div className="mx-auto flex max-w-[1600px] flex-col gap-3"><header className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><h1 className="text-xl font-semibold tracking-tight">Test Cases</h1><Badge variant="secondary" className="font-mono">90</Badge><Badge variant="outline">Demo data</Badge></div><div className="flex flex-wrap items-center gap-2"><Button variant="outline" size="sm" disabled={!selected.size}><Play data-icon="inline-start"/>Run Selected</Button><Button className="gap-2" onClick={() => openCreate(null)}><Plus/>New Test Case</Button></div></header>
    <CaseFiltersBar filters={filters} view={view} savedView={savedView} onChange={(next) => { setFilters(next); setSavedView('all'); }} onClear={clearFilters} onSavedView={chooseSavedView} onViewChange={setView}/>
    {selected.size > 0 && <section aria-label="Bulk actions" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2"><div className="flex items-center gap-2"><Badge>{selected.size}</Badge><span className="text-xs">{selected.size} selected</span></div><div className="flex flex-wrap gap-1"><Button size="sm" variant="outline"><Play data-icon="inline-start"/>Run</Button><Button size="sm" variant="outline">Move to Suite</Button><Button size="sm" variant="outline">Add Tag</Button><Button size="sm" variant="outline">Change Status</Button><Button size="sm" variant="destructive">Delete</Button></div></section>}
    {!filtered.length ? <EmptyState onClear={clearFilters} onCreate={openCreate}/> : view === 'table' ? <CaseTable items={filtered} selected={selected} onToggle={toggleCase} onToggleAll={toggleAll}/> : <GroupedCases items={filtered} selected={selected} onToggle={toggleCase}/>}
    <CreateCaseDialog open={createOpen} onOpenChange={setCreateOpen} initialType={createType}/>
    <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>Showing {filtered.length ? `1–${filtered.length}` : 0} of 90 · {filtered.length} demo rows available</span><div className="flex items-center gap-1"><span>Rows:</span><span className="font-mono">10</span><Button variant="outline" size="icon-xs" aria-label="Previous page" disabled>‹</Button><Button size="icon-xs" aria-current="page">1</Button><Button variant="outline" size="icon-xs" aria-label="Next page" disabled>›</Button></div></footer>
  </div></AppShell>;
}

function GroupedCases({ items, selected, onToggle }: { items: typeof testCases; selected: Set<string>; onToggle: (id: string, checked: boolean) => void }) {
  return <section className="flex flex-col gap-3">{caseSuites.map((suite) => {
    const rows = items.filter((item) => item.suite === suite);
    if (!rows.length) return null;
    return <section key={suite} className="overflow-hidden rounded-lg border bg-card"><header className="flex items-center justify-between border-b bg-muted/40 px-3 py-2"><div className="flex items-center gap-2"><CirclePlus className="size-4 text-primary"/><strong className="text-sm">{suite}</strong><Badge variant="secondary">{rows.length}</Badge></div><code className="text-xs text-muted-foreground">{rows.map(({ id }) => id).join(', ')}</code></header><div className="divide-y">{rows.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2"><div className="flex min-w-0 items-center gap-2"><Checkbox aria-label={`Select ${item.id}`} checked={selected.has(item.id)} onCheckedChange={(checked) => onToggle(item.id, checked === true)}/><code className="text-xs text-muted-foreground">{item.id}</code><span className="truncate text-sm">{item.name}</span></div><span className="text-xs text-muted-foreground">{item.result}</span></div>)}</div></section>;
  })}</section>;
}


function EmptyState({ onClear, onCreate }: { onClear: () => void; onCreate: (type: CaseItem['type']) => void }) {
  return <section className="flex flex-col items-center gap-4 rounded-lg border bg-card px-6 py-12 text-center"><div className="grid size-16 place-items-center rounded-full bg-muted text-primary"><CirclePlus className="size-8"/></div><div><h2 className="font-semibold">No test cases found</h2><p className="mt-1 max-w-md text-sm text-muted-foreground">Create your first UI or API test case, or clear the active filters to view existing cases.</p></div><div className="flex gap-2"><Button onClick={() => onCreate('UI')}><Globe data-icon="inline-start"/>Create UI Test</Button><Button variant="outline" onClick={() => onCreate('API')}><Webhook data-icon="inline-start"/>Create API Test</Button><Button variant="ghost" onClick={onClear}>Clear filters</Button></div></section>;
}
