import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AppShell } from './components/layout/app-shell';
import { DashboardPage } from './features/dashboard/dashboard-page';

const TestSuitesPage = lazy(() => import('./features/test-suites/test-suites-page').then(({ TestSuitesPage }) => ({ default: TestSuitesPage })));
const TestCasesPage = lazy(() => import('./features/test-cases/test-cases-page').then(({ TestCasesPage }) => ({ default: TestCasesPage })));
const CreateTestCasePage = lazy(() => import('./features/test-cases/create-test-case-page').then(({ CreateTestCasePage }) => ({ default: CreateTestCasePage })));
const TestRunsPage = lazy(() => import('./features/test-runs/test-runs-page').then(({ TestRunsPage }) => ({ default: TestRunsPage })));
const TestRunDetailPage = lazy(() => import('./features/test-runs/test-run-detail-page').then(({ TestRunDetailPage }) => ({ default: TestRunDetailPage })));
const EnvironmentsPage = lazy(() => import('./features/environments/environments-page').then(({ EnvironmentsPage }) => ({ default: EnvironmentsPage })));
const SettingsPage = lazy(() => import('./features/settings/settings-page').then(({ SettingsPage }) => ({ default: SettingsPage })));

export default function App() {
  return <Routes>
    <Route path="/" element={<DashboardPage/>}/>
    <Route path="/test-suites" element={<Suspense fallback={<Skeleton className="h-screen w-full"/>}><TestSuitesPage/></Suspense>}/>
    <Route path="/test-cases" element={<Suspense fallback={<Skeleton className="h-screen w-full"/>}><TestCasesPage/></Suspense>}/>
    <Route path="/test-cases/new" element={<Suspense fallback={<Skeleton className="h-screen w-full"/>}><CreateTestCasePage/></Suspense>}/>
    <Route path="/test-runs" element={<Suspense fallback={<Skeleton className="h-screen w-full"/>}><TestRunsPage/></Suspense>}/>
    <Route path="/test-runs/:runId" element={<Suspense fallback={<Skeleton className="h-screen w-full"/>}><TestRunDetailPage/></Suspense>}/>
    <Route path="/environments" element={<Suspense fallback={<Skeleton className="h-screen w-full"/>}><EnvironmentsPage/></Suspense>}/>
    <Route path="/reports" element={<ComingSoonPage pageTitle="Reports"/>}/>
    <Route path="/settings" element={<Suspense fallback={<Skeleton className="h-screen w-full"/>}><SettingsPage/></Suspense>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>;
}

function ComingSoonPage({ pageTitle }: { pageTitle: string }) {
  return <AppShell pageTitle={pageTitle}><section className="mx-auto flex max-w-lg flex-col items-start gap-3 rounded-lg border bg-card p-6"><h1 className="text-lg font-semibold">{pageTitle} belum tersedia</h1><p className="text-sm text-muted-foreground">Halaman ini belum diimplementasikan. Konten yang ditampilkan di bagian lain masih menggunakan data demo.</p><Button render={<Link to="/"/>} variant="outline">Kembali ke Dashboard</Button></section></AppShell>;
}
