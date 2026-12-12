import { AlertTriangle, CheckCircle2, ChevronDown, CircleX, FolderOpen, Timer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import type { TestCase, TestSuite } from '../test-suites-data';

const statusStyle = {
  Passed: 'border-transparent bg-success/15 text-success',
  Failed: 'border-transparent bg-destructive/10 text-destructive',
  Flaky: 'border-transparent bg-warning/20 text-warning',
};

export function SuiteGroup({ suite, visibleCases, selectedIds, onToggleCase, onToggleSuite }: {
  suite: TestSuite;
  visibleCases: TestCase[];
  selectedIds: Set<string>;
  onToggleCase: (id: string, selected: boolean) => void;
  onToggleSuite: (suite: TestSuite, selected: boolean) => void;
}) {
  const selectedCount = suite.cases.filter(({ id }) => selectedIds.has(id)).length;
  const suiteChecked = selectedCount === suite.cases.length;

  return <details open={suite.initiallyOpen || visibleCases.length < suite.cases.length} className="group/suite"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-muted/40 px-3 py-2.5 transition-colors hover:bg-muted/70 [&::-webkit-details-marker]:hidden"><div className="flex min-w-0 items-center gap-2"><span className="text-muted-foreground transition-transform group-open/suite:rotate-180"><ChevronDown className="size-4"/></span><Checkbox aria-label={`Select ${suite.name}`} checked={suiteChecked} onClick={(event) => event.stopPropagation()} onCheckedChange={(checked) => onToggleSuite(suite, checked === true)}/><FolderOpen className="size-4 shrink-0 text-primary"/><span className="truncate text-sm font-semibold">{suite.name}</span><Badge variant="outline" className="hidden font-mono text-[10px] sm:inline-flex">{suite.count}</Badge><Badge variant="outline" className="hidden items-center gap-1 font-mono text-[10px] text-muted-foreground md:inline-flex"><Timer className="size-3"/>{suite.schedule}</Badge></div><div className="flex shrink-0 items-center gap-2"><span className="hidden text-xs text-muted-foreground sm:inline">{suite.owner}</span><Badge className={statusStyle[suite.status]}>{suite.status === 'Failed' ? '1 Failed' : suite.status}</Badge></div></summary><Separator/><ul className="divide-y divide-border/70">{visibleCases.map((testCase) => <li key={testCase.id} className="flex min-w-0 items-center justify-between gap-3 px-3 py-2 pl-9 transition-colors hover:bg-muted/30 sm:pl-12"><div className="flex min-w-0 items-center gap-2"><Checkbox aria-label={`Select ${testCase.id}`} checked={selectedIds.has(testCase.id)} onCheckedChange={(checked) => onToggleCase(testCase.id, checked === true)}/><CaseStatus status={testCase.status}/><code className="shrink-0 text-[11px] text-muted-foreground">{testCase.id}</code><span className="truncate text-xs font-medium">{testCase.title}</span><div className="hidden min-w-0 gap-1 lg:flex">{testCase.tags.map((tag) => <Badge key={tag} variant="secondary" className="h-5 px-1.5 font-mono text-[10px]">{tag}</Badge>)}</div></div><div className="flex shrink-0 items-center gap-3 text-[11px] text-muted-foreground"><span className="hidden xl:inline">{testCase.owner}</span><code>{testCase.duration}</code></div></li>)}</ul>{visibleCases.length === 0 && <div className="px-12 py-3 text-xs text-muted-foreground">No test cases match these filters.</div>}</details>;
}

function CaseStatus({ status }: { status: TestCase['status'] }) {
  const Icon = status === 'Passed' ? CheckCircle2 : status === 'Failed' ? CircleX : AlertTriangle;
  const color = status === 'Passed' ? 'text-success' : status === 'Failed' ? 'text-destructive' : 'text-warning';
  return <Icon aria-label={status} className={`size-4 shrink-0 ${color}`}/>;
}
