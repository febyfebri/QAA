import { Bookmark, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { caseOwners, caseSuites, caseTags, type CaseItem } from '../test-cases-data';

export type CaseFilters = { query: string; type: string; suite: string; status: string; priority: string; tag: string; owner: string; result: string };
export type ViewMode = 'table' | 'grouped';

export function CaseFiltersBar({ filters, view, savedView, onChange, onClear, onSavedView, onViewChange }: {
  filters: CaseFilters; view: ViewMode; savedView: string; onChange: (filters: CaseFilters) => void; onClear: () => void;
  onSavedView: (view: string) => void; onViewChange: (view: ViewMode) => void;
}) {
  const set = (key: keyof CaseFilters, value: string) => onChange({ ...filters, [key]: value });
  return <section aria-label="Filter test cases" className="flex flex-col gap-2 rounded-lg border bg-card p-2"><div className="flex flex-wrap items-center gap-2"><div className="relative min-w-[220px] flex-1"><Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input aria-label="Search by name, tag, or ID" value={filters.query} onChange={(event) => set('query', event.target.value)} placeholder="Search by name, tag, or ID" className="pl-8"/></div>
      <Filter label="Type" value={filters.type} options={['all','UI','API']} onChange={(value) => set('type', value)}/><Filter label="Suite" value={filters.suite} options={['all', ...caseSuites]} onChange={(value) => set('suite', value)}/><Filter label="Status" value={filters.status} options={['all','Ready','Draft','Deprecated']} onChange={(value) => set('status', value)}/><Filter label="Priority" value={filters.priority} options={['all','Critical','High','Medium','Low']} onChange={(value) => set('priority', value)}/><Filter label="Tag" value={filters.tag} options={['all', ...caseTags]} onChange={(value) => set('tag', value)}/><Filter label="Owner" value={filters.owner} options={['all', ...caseOwners]} onChange={(value) => set('owner', value)}/><Filter label="Last Result" value={filters.result} options={['all','Passed','Failed','Flaky','Not run']} onChange={(value) => set('result', value)}/><Button variant="ghost" size="sm" onClick={onClear}>Clear filters</Button></div>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2"><Select value={savedView} onValueChange={(value) => onSavedView(value ?? 'all')}><SelectTrigger aria-label="Saved views" size="sm" className="w-fit"><Bookmark/><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Saved views</SelectItem><SelectItem value="failing">My Failing Tests</SelectItem><SelectItem value="critical">Critical Checkout</SelectItem><SelectItem value="flaky">Flaky Watchlist</SelectItem><SelectItem value="empty">Empty State Preview</SelectItem></SelectContent></Select><ToggleGroup value={[view]} onValueChange={(value) => { const next = value[0]; if (next === 'table' || next === 'grouped') onViewChange(next); }} variant="outline" size="sm" spacing={0} aria-label="View mode"><ToggleGroupItem value="table">Table</ToggleGroupItem><ToggleGroupItem value="grouped">Grouped</ToggleGroupItem></ToggleGroup></div></section>;
}

function Filter({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  const display = (option: string) => option === 'all' ? 'All' : option.includes('|') ? option.split('|')[1] : option;
  const selected = value.includes('|') ? value.split('|')[1] : value;
  return <div className="flex items-center gap-1"><span className="text-[11px] text-muted-foreground">{label}:</span><Select value={value} onValueChange={(next) => onChange(next ?? 'all')}><SelectTrigger aria-label={`Filter by ${label}`} size="sm" className="max-w-40 font-label text-xs"><SelectValue>{selected === 'all' ? 'All' : selected}</SelectValue></SelectTrigger><SelectContent align="end">{options.map((option) => <SelectItem key={option} value={option}>{display(option)}</SelectItem>)}</SelectContent></Select></div>;
}

export const initialCaseFilters: CaseFilters = { query: '', type: 'all', suite: 'all', status: 'all', priority: 'all', tag: 'all', owner: 'all', result: 'all' };

export function filterCase(item: CaseItem, filters: CaseFilters) {
  const query = filters.query.trim().toLowerCase();
  return (!query || `${item.id} ${item.name} ${item.tags.join(' ')}`.toLowerCase().includes(query)) && (filters.type === 'all' || item.type === filters.type) && (filters.suite === 'all' || item.suite === filters.suite) && (filters.status === 'all' || item.status === filters.status) && (filters.priority === 'all' || item.priority === filters.priority) && (filters.tag === 'all' || item.tags.includes(filters.tag)) && (filters.owner === 'all' || filters.owner === `${item.initials}|${item.owner}`) && (filters.result === 'all' || item.result === filters.result);
}
