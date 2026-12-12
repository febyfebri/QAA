import { lazy, Suspense } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const SuiteHealthChart = lazy(() => import('./suite-health-chart').then(({ SuiteHealthChart }) => ({ default: SuiteHealthChart })));

export function SuiteHealth() {
  return <Card className="rounded-lg shadow-none"><CardHeader className="flex-row items-center justify-between p-3"><CardTitle className="text-sm">Suite Health</CardTitle><Badge variant="outline">3 suites</Badge></CardHeader><CardContent className="h-52 p-3 pt-0"><Suspense fallback={<Skeleton className="h-full w-full"/>}><SuiteHealthChart/></Suspense></CardContent></Card>;
}
