import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Activity, BarChart3, CheckSquare, CircleHelp, FolderOpen, Gauge, Moon, PanelLeftClose, PanelLeftOpen, PlayCircle, Settings, ShieldCheck, Sun, TestTube2, Timer, Workflow } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const navItems = [
  { label: 'Dashboard', path: '/', icon: Gauge },
  { label: 'Test Suites', path: '/test-suites', icon: FolderOpen },
  { label: 'Test Cases', path: '/test-cases', icon: CheckSquare },
  { label: 'Test Runs', path: '/test-runs', icon: PlayCircle },
  { label: 'Environments', path: '/environments', icon: Workflow },
  { label: 'Reports', path: '/reports', icon: BarChart3 },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export function AppShell({ pageTitle, children }: { pageTitle: string; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('testflow-theme') === 'dark');
  return <div className={`${darkMode ? 'dark' : ''} flex min-h-screen flex-col bg-background text-foreground`}><AppHeader pageTitle={pageTitle} collapsed={collapsed} darkMode={darkMode} onToggleSidebar={() => setCollapsed(!collapsed)} onToggleTheme={() => setDarkMode((current) => { const next = !current; localStorage.setItem('testflow-theme', next ? 'dark' : 'light'); return next; })}/><div className="flex min-h-0 flex-1"><AppSidebar collapsed={collapsed}/><main className="min-w-0 flex-1 overflow-auto p-4 sm:p-5">{children}</main></div><AppFooter/></div>;
}

function AppHeader({ pageTitle, collapsed, darkMode, onToggleSidebar, onToggleTheme }: { pageTitle: string; collapsed: boolean; darkMode: boolean; onToggleSidebar: () => void; onToggleTheme: () => void }) {
  return <header className="flex h-12 shrink-0 items-center justify-between border-b px-4"><div className="flex min-w-0 items-center gap-2 text-xs"><Button variant="ghost" size="icon-sm" aria-label="Toggle sidebar" onClick={onToggleSidebar}>{collapsed ? <PanelLeftOpen/> : <PanelLeftClose/>}</Button><span className="text-muted-foreground">Acme Storefront</span><span className="text-muted-foreground">/</span><strong>{pageTitle}</strong></div><div className="flex items-center gap-2"><Select defaultValue="staging"><SelectTrigger aria-label="Environment" size="sm" className="hidden sm:flex"><span className="size-2 rounded-full bg-warning"/><SelectValue/></SelectTrigger><SelectContent align="end"><SelectItem value="staging">Staging</SelectItem><SelectItem value="production">Production</SelectItem></SelectContent></Select><Select defaultValue="chromium"><SelectTrigger aria-label="Browser engine" size="sm" className="hidden md:flex"><TestTube2 className="text-primary"/><SelectValue/></SelectTrigger><SelectContent align="end"><SelectItem value="chromium">Chromium</SelectItem><SelectItem value="firefox">Firefox</SelectItem><SelectItem value="webkit">WebKit</SelectItem></SelectContent></Select><Badge variant="destructive"><Activity data-icon="inline-start"/>1 Failed · 1.42s</Badge><Button variant="outline" size="icon-sm" aria-label="Toggle light and dark mode" onClick={onToggleTheme}>{darkMode ? <Sun/> : <Moon/>}</Button><Button className="rounded-full" size="icon-sm" aria-label="Sarah Kim account menu">SK</Button></div></header>;
}

function AppSidebar({ collapsed }: { collapsed: boolean }) {
  return <aside className={`hidden shrink-0 flex-col justify-between border-r bg-muted/40 transition-[width] duration-200 lg:flex ${collapsed ? 'w-16' : 'w-60'}`}><div className="flex flex-col gap-4 p-3"><div className={`flex items-center gap-2 px-1 ${collapsed ? 'justify-center' : ''}`}><span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground"><Activity className="size-4"/></span>{!collapsed && <><strong className="text-sm">TestFlow</strong><span className="ml-auto font-mono text-[11px] text-muted-foreground">v2.4</span></>}</div><Select defaultValue="acme-storefront"><SelectTrigger aria-label="Select project" size="sm" className={`w-full ${collapsed ? 'justify-center px-1' : ''}`}><span className="size-2 shrink-0 rounded-sm bg-primary"/>{!collapsed && <SelectValue/>}</SelectTrigger><SelectContent align="start"><SelectItem value="acme-storefront">Acme Storefront</SelectItem><SelectItem value="checkout-portal">Checkout Portal</SelectItem><SelectItem value="mobile-app">Mobile App</SelectItem></SelectContent></Select><nav aria-label="Main navigation" className="flex flex-col gap-1">{navItems.map(({ label, path, icon: Icon }) => <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => `${isActive ? 'bg-accent font-medium text-primary' : 'text-muted-foreground hover:bg-accent hover:text-foreground'} flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${collapsed ? 'justify-center' : ''}`} title={collapsed ? label : undefined}><Icon className="size-4 shrink-0"/>{!collapsed && label}</NavLink>)}</nav></div><div className="border-t p-3">{!collapsed && <><div className="mb-2 flex justify-between text-xs"><span className="text-muted-foreground">Suite Health</span><span className="font-mono text-success">94.2%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full w-[94%] rounded-full bg-success"/></div><div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-3.5"/>Secure workspace <CircleHelp className="ml-auto size-3.5"/></div></>}</div></aside>;
}

function AppFooter() {
  return <footer className="flex h-7 shrink-0 items-center justify-between gap-3 border-t bg-muted/30 px-4 text-[11px] text-muted-foreground"><div className="flex items-center gap-3"><span className="hidden items-center gap-2 sm:flex">Execution <span className="h-1.5 w-24 overflow-hidden rounded-full bg-muted"><span className="block h-full w-[85%] bg-primary"/></span><span className="font-mono">6/7 steps</span></span><span className="font-mono"><Timer className="mr-1 inline size-3"/>1.42s</span></div><div className="flex items-center gap-3"><span className="text-success">5 Passed</span><span className="text-destructive">1 Failed</span><span className="text-warning">1 Skipped</span></div></footer>;
}
