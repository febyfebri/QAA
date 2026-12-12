import { useState } from 'react';
import { FolderPlus, Play, Tag, UserRoundPlus } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  suites as initialSuites,
  type CaseStatus,
  type TestCase,
  type TestSuite,
} from './test-suites-data';
import {
  CreateSuiteDialog,
  type CreateSuiteValues,
} from './components/create-suite-dialog';
import { SuiteFiltersBar, type SuiteFilters } from './components/suite-filters';
import { SuiteGroup } from './components/suite-group';
import { useCreateTestSuite, useTestSuites, type TestSuite as ApiTestSuite } from './test-suites-api';

const defaultFilters: SuiteFilters = { query: '', tag: 'all', status: 'all', owner: 'all' };

function toUiSuite(suite: ApiTestSuite): TestSuite {
  const demo = initialSuites.find(
    (item) => item.name.toLowerCase() === suite.name.toLowerCase(),
  );
  const cases = demo?.cases ?? [];
  const status: CaseStatus =
    suite.status === 'Failed' ? 'Failed' : suite.status === 'Flaky' ? 'Flaky' : 'Passed';

  return {
    id: suite.id,
    name: suite.name,
    count: demo?.count ?? cases.length,
    schedule: suite.runOnSchedule ? suite.cronExpression : 'Manual',
    owner: suite.owner || 'Unassigned',
    status,
    initiallyOpen: demo?.initiallyOpen,
    cases,
  };
}

export function TestSuitesPage() {
  const [filters, setFilters] = useState(defaultFilters);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [createOpen, setCreateOpen] = useState(false);
  const { data: apiSuites = [], isLoading, isError, error, refetch } = useTestSuites();
  const createSuite = useCreateTestSuite();

  const suiteList = apiSuites.map(toUiSuite);

  const toggleCase = (id: string, selected: boolean) => setSelectedIds((current) => {
    const next = new Set(current);
    if (selected) next.add(id); else next.delete(id);
    return next;
  });
  const toggleSuite = (suite: TestSuite, selected: boolean) => setSelectedIds((current) => {
    const next = new Set(current);
    suite.cases.forEach(({ id }) => selected ? next.add(id) : next.delete(id));
    return next;
  });

  const handleCreateSuite = async (values: CreateSuiteValues): Promise<boolean> => {
    try {
      await createSuite.mutateAsync(values);
      return true;
    } catch {
      return false;
    }
  };

  const visibleSuites = suiteList.map((suite) => {
    const visibleCases = suite.cases.filter((testCase) => matchesCase(testCase, suite, filters));
    const suiteMatchesQuery = suite.name.toLowerCase().includes(filters.query.trim().toLowerCase());
    const suiteMatchesOwner = filters.owner === 'all' || suite.owner === filters.owner;
    const groupFiltersMatch = (filters.tag === 'all' || suite.cases.some((testCase) => testCase.tags.includes(filters.tag))) && (filters.status === 'all' || suite.status === filters.status);
    return { suite, visibleCases: suiteMatchesQuery ? visibleCases.filter((testCase) => matchesCase(testCase, suite, { ...filters, query: '' })) : visibleCases, show: (suiteMatchesQuery && suiteMatchesOwner && groupFiltersMatch) || visibleCases.length > 0 };
  }).filter(({ show }) => show);

  const totalCases = suiteList.reduce((total, suite) => total + suite.count, 0);
  const parentSuiteOptions = [
    { value: 'none', label: 'None (Top-level suite)' },
    ...apiSuites.map((suite) => ({ value: suite.id, label: suite.name })),
  ];

  return (
    <AppShell pageTitle="Test Suites">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-3">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Test Suites</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              {suiteList.length} active suites · {totalCases} test cases · Automated schedules enabled
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)}>
            <FolderPlus data-icon="inline-start" />
            New Suite
          </Button>
        </header>

        {createSuite.isError && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            Gagal membuat test suite: {createSuite.error.message}
          </p>
        )}

        <SuiteFiltersBar filters={filters} onChange={setFilters} />

        {selectedIds.size > 0 && (
          <section aria-label="Bulk actions" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
            <div className="flex items-center gap-2">
              <Badge>{selectedIds.size} selected</Badge>
              <span className="text-xs text-muted-foreground">Apply actions to selected test cases</span>
            </div>
            <div className="flex items-center gap-1">
              <Button size="sm"><Play data-icon="inline-start" />Run Selected</Button>
              <Button size="sm" variant="outline"><UserRoundPlus data-icon="inline-start" />Assign Owner</Button>
              <Button size="sm" variant="outline"><Tag data-icon="inline-start" />Add Tag</Button>
              <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}>Clear</Button>
            </div>
          </section>
        )}

        <section aria-label="Test suites" className="overflow-hidden rounded-lg border bg-card">
          {isLoading ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Memuat test suite...</p>
          ) : isError ? (
            <div className="flex flex-col items-center gap-2 p-8 text-center">
              <p className="text-sm text-destructive">Gagal memuat test suite: {error.message}</p>
              <Button size="sm" variant="outline" onClick={() => void refetch()}>Coba lagi</Button>
            </div>
          ) : visibleSuites.length ? (
            visibleSuites.map(({ suite, visibleCases }) => (
              <SuiteGroup key={suite.id} suite={suite} visibleCases={visibleCases} selectedIds={selectedIds} onToggleCase={toggleCase} onToggleSuite={toggleSuite} />
            ))
          ) : (
            <p className="p-8 text-center text-sm text-muted-foreground">
              {suiteList.length ? 'No suites match these filters.' : 'Belum ada test suite. Buat yang pertama.'}
            </p>
          )}
        </section>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Showing {visibleSuites.length} of {suiteList.length} suites</span>
          <span>{selectedIds.size} test cases selected</span>
        </div>
      </div>

      <CreateSuiteDialog open={createOpen} onOpenChange={setCreateOpen} onCreate={handleCreateSuite} parentSuiteOptions={parentSuiteOptions} />
    </AppShell>
  );
}

function matchesCase(testCase: TestCase, suite: TestSuite, filters: SuiteFilters) {
  const query = filters.query.trim().toLowerCase();
  const matchesQuery = !query || `${suite.name} ${testCase.id} ${testCase.title} ${testCase.tags.join(' ')}`.toLowerCase().includes(query);
  return matchesQuery && (filters.tag === 'all' || testCase.tags.includes(filters.tag)) && (filters.status === 'all' || testCase.status === filters.status) && (filters.owner === 'all' || testCase.owner === filters.owner);
}
