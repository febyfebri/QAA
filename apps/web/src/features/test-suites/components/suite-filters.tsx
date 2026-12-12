import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { suiteOwners, suiteTags } from '../test-suites-data';

export type SuiteFilters = { query: string; tag: string; status: string; owner: string };

export function SuiteFiltersBar({ filters, onChange }: { filters: SuiteFilters; onChange: (filters: SuiteFilters) => void }) {
  const set = (key: keyof SuiteFilters, value: string) => onChange({ ...filters, [key]: value });
  return <section aria-label="Filter test suites" className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2"><div className="relative min-w-[220px] flex-1"><Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input aria-label="Filter suites or test cases" value={filters.query} onChange={(event) => set('query', event.target.value)} placeholder="Filter suites or test cases..." className="pl-8"/></div><FilterSelect label="Tag" value={filters.tag} onChange={(value) => set('tag', value)} options={['all', ...suiteTags]}/><FilterSelect label="Status" value={filters.status} onChange={(value) => set('status', value)} options={['all', 'Passed', 'Failed', 'Flaky']}/><FilterSelect label="Owner" value={filters.owner} onChange={(value) => set('owner', value)} options={['all', ...suiteOwners]}/></section>;
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return <div className="flex items-center gap-1.5"><span className="text-xs text-muted-foreground">{label}:</span><Select value={value} onValueChange={(next) => onChange(next ?? 'all')}><SelectTrigger aria-label={`Filter by ${label.toLowerCase()}`} size="sm" className="max-w-40 font-mono text-xs"><SelectValue/></SelectTrigger><SelectContent align="end">{options.map((option) => <SelectItem key={option} value={option}>{option === 'all' ? 'All' : option}</SelectItem>)}</SelectContent></Select></div>;
}
