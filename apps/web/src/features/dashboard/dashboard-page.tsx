import { lazy, Suspense } from 'react';
import { Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AppShell } from '@/components/layout/app-shell';
import { MetricCards } from './components/metric-card';
import { SuiteHealth } from './components/suite-health';
import { FlakyTests, RecentRuns } from './components/dashboard-tables';

const PassRateChart = lazy(() => import('./components/pass-rate-chart').then(({ PassRateChart }) => ({ default: PassRateChart })));

export function DashboardPage() {
  return <AppShell pageTitle="Dashboard"><div className="mx-auto flex max-w-[1600px] flex-col gap-4"><header className="flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2"><h1 className="text-xl font-semibold tracking-tight">Quality Overview</h1><Badge variant="outline">Demo data</Badge></div><p className="mt-1 text-xs text-muted-foreground">Automated regression telemetry across 6 test suites · Example dashboard data</p></div><div className="flex items-center gap-2"><Button variant="outline" size="sm">Last 30 Days</Button><Button size="sm"><Play data-icon="inline-start"/>Trigger Suite Run</Button></div></header><MetricCards/><section className="grid gap-3 xl:grid-cols-[1.55fr_1fr]"><Suspense fallback={<Skeleton className="h-72 rounded-lg"/>}><PassRateChart/></Suspense><SuiteHealth/></section><section className="grid gap-3 xl:grid-cols-[1fr_1.35fr]"><RecentRuns/><FlakyTests/></section></div></AppShell>;
}
