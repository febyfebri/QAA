import { useState } from 'react';
import {
  Activity, CheckCircle2, Download, Eye, EyeOff, Lock, MoreHorizontal,
  Plus, Search, Upload, UserPlus,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { initialEnvironments, type EnvironmentItem } from './environments-data';

const tabs = [
  { id: 'general', label: 'General' },
  { id: 'variables', label: 'Variables' },
  { id: 'credentials', label: 'Credentials' },
  { id: 'browsers', label: 'Browsers & Devices' },
  { id: 'hooks', label: 'Hooks' },
] as const;

const statusDot: Record<EnvironmentItem['status'], string> = {
  Online: 'bg-success',
  Degraded: 'bg-warning',
  Offline: 'bg-destructive',
};

const tagClass = (tag: string) => {
  if (tag === 'Default') return 'bg-primary/10 text-primary';
  if (tag === 'Protected') return 'bg-warning/15 text-warning';
  return 'bg-muted text-muted-foreground';
};

export function EnvironmentsPage() {
  const [envs, setEnvs] = useState<EnvironmentItem[]>(initialEnvironments);
  const [selectedId, setSelectedId] = useState('staging');
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]['id']>('general');
  const [dirty, setDirty] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Set<number>>(() => new Set());
  const [connChecked, setConnChecked] = useState(false);

  const selected = envs.find((e) => e.id === selectedId) ?? envs[0];
  const q = search.trim().toLowerCase();
  const filtered = envs.filter((e) => !q || `${e.name} ${e.url} ${e.tag}`.toLowerCase().includes(q));

  const updateSelected = (patch: Partial<EnvironmentItem>) => {
    setDirty(true);
    setEnvs((cur) => cur.map((e) => (e.id === selected.id ? { ...e, ...patch } : e)));
  };

  const addEnvironment = () => {
    const id = `env-${envs.length + 1}`;
    const created: EnvironmentItem = {
      ...initialEnvironments[2],
      id,
      name: `Custom Env ${envs.length + 1}`,
      url: 'https://preview.acme.dev',
      tag: 'Custom',
      statusText: 'Online (55ms)',
      checkedAt: 'Just now',
    };
    setEnvs((cur) => [...cur, created]);
    setSelectedId(id);
    setActiveTab('general');
    setDirty(true);
  };

  const toggleReveal = (id: number) =>
    setRevealedIds((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  const addVariable = () => {
    const nextId = (selected.variables.at(-1)?.id ?? 0) + 1;
    updateSelected({
      variables: [
        ...selected.variables,
        { id: nextId, key: `NEW_VAR_${nextId}`, value: 'value', type: 'plain', scope: 'Global' },
      ],
    });
  };

  return (
    <AppShell pageTitle="Environments">
      <div className="-m-4 flex h-[calc(100vh-4.75rem)] flex-col overflow-hidden md:flex-row sm:-m-5">
        {/* Master Left Pane (320px) */}
        <aside aria-label="Environments list" className="flex w-full shrink-0 flex-col border-b border-border bg-card md:w-[320px] md:border-b-0 md:border-r">
          <div className="flex flex-col gap-2.5 border-b border-border p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-base font-semibold">Environments</h1>
              <Button type="button" size="sm" className="h-7 px-2.5 text-[11px]" onClick={addEnvironment}>
                + New Environment
              </Button>
            </div>

            <div className="flex items-center gap-1.5 rounded border border-input bg-muted/40 px-2.5 py-1.5">
              <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <input
                aria-label="Search environments"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search environments..."
                className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
              />
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-2.5">
            {filtered.map((env) => {
              const active = env.id === selected.id;
              return (
                <button
                  key={env.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => { setSelectedId(env.id); setConnChecked(false); }}
                  className={`flex w-full flex-col gap-1.5 rounded-md border p-2.5 text-left transition-colors ${
                    active ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-primary/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className={`size-2 shrink-0 rounded-full ${statusDot[env.status]}`} title={env.status} />
                      <span className="truncate text-xs font-semibold">{env.name}</span>
                    </div>
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${tagClass(env.tag)}`}>{env.tag}</span>
                  </div>
                  <div className="truncate font-mono text-[11px] text-muted-foreground">{env.url}</div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                    <span>{env.statusText}</span>
                    <span>{env.checkedAt}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Detail Right Pane */}
        <section aria-label="Environment configuration" className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex shrink-0 flex-col gap-2 border-b border-border bg-card px-5 pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className={`size-2.5 shrink-0 rounded-full ${statusDot[selected.status]}`} aria-hidden="true" />
                <h2 className="truncate text-lg font-semibold">{selected.name}</h2>
                <span className={`rounded px-2 py-0.5 text-[11px] font-medium ${tagClass(selected.tag)}`}>{selected.tag}</span>
              </div>
              <span className="font-mono text-xs text-muted-foreground">{selected.url}</span>
            </div>

            <div role="tablist" aria-label="Environment settings tabs" className="flex items-center gap-5 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`whitespace-nowrap border-b-2 py-2 text-xs font-medium transition-colors ${
                    activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {activeTab === 'general' && (
              <div className="flex max-w-2xl flex-col gap-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium">Environment Name</span>
                    <input
                      value={selected.name}
                      onChange={(e) => updateSelected({ name: e.target.value })}
                      className="h-9 rounded-md border border-input bg-card px-2.5 text-xs outline-none focus:border-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium">Base URL</span>
                    <input
                      type="url"
                      value={selected.url}
                      onChange={(e) => updateSelected({ url: e.target.value })}
                      className="h-9 rounded-md border border-input bg-card px-2.5 font-mono text-xs outline-none focus:border-primary"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium">Description</span>
                  <textarea
                    rows={2}
                    value={selected.description}
                    onChange={(e) => updateSelected({ description: e.target.value })}
                    className="rounded-md border border-input bg-card px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                  />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium">Step Timeout (ms)</span>
                    <input
                      type="number"
                      value={selected.stepTimeout}
                      onChange={(e) => updateSelected({ stepTimeout: Number(e.target.value) })}
                      className="h-9 rounded-md border border-input bg-card px-2.5 font-mono text-xs tabular-nums outline-none focus:border-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium">Navigation Timeout (ms)</span>
                    <input
                      type="number"
                      value={selected.navTimeout}
                      onChange={(e) => updateSelected({ navTimeout: Number(e.target.value) })}
                      className="h-9 rounded-md border border-input bg-card px-2.5 font-mono text-xs tabular-nums outline-none focus:border-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium">Retry Count</span>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={selected.retries}
                      onChange={(e) => updateSelected({ retries: Number(e.target.value) })}
                      className="h-9 rounded-md border border-input bg-card px-2.5 font-mono text-xs tabular-nums outline-none focus:border-primary"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3.5">
                  <div className="flex items-center gap-2.5">
                    <Button type="button" size="sm" variant="outline" onClick={() => setConnChecked(true)}>
                      <Activity className="size-4" />
                      Test Connection
                    </Button>
                    <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-0.5 font-mono text-[11px] text-success tabular-nums">
                      <CheckCircle2 className="size-3.5" />
                      <span>{connChecked ? '200 OK · 38ms' : '200 OK · 42ms'}</span>
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">TLS 1.3 verified</span>
                </div>
              </div>
            )}

            {activeTab === 'variables' && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs">
                  <Lock className="size-4 text-primary" aria-hidden="true" />
                  <span>Secrets are encrypted and never shown in logs.</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">{selected.variables.length} environment variables</span>
                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" variant="outline" className="h-7 text-xs">
                      <Upload className="size-3.5" />
                      Import .env
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="h-7 text-xs">
                      <Download className="size-3.5" />
                      Export
                    </Button>
                    <Button type="button" size="sm" className="h-7 text-xs" onClick={addVariable}>
                      <Plus className="size-3.5" />
                      Add Variable
                    </Button>
                  </div>
                </div>

                <div className="overflow-hidden rounded-lg border border-border bg-card">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-medium">Key</th>
                        <th className="px-3 py-2 font-medium">Value</th>
                        <th className="px-3 py-2 font-medium">Type</th>
                        <th className="px-3 py-2 font-medium">Scope</th>
                        <th className="px-3 py-2 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {selected.variables.map((v) => {
                        const revealed = revealedIds.has(v.id);
                        return (
                          <tr key={v.id}>
                            <td className="px-3 py-2 font-mono text-[11px]">{v.key}</td>
                            <td className="px-3 py-2 font-mono text-[11px]">
                              {v.type === 'secret' ? (
                                <div className="flex items-center gap-2">
                                  <span>{revealed ? v.value : '••••••••••••'}</span>
                                  <button type="button" aria-label="Reveal secret" onClick={() => toggleReveal(v.id)} className="text-muted-foreground hover:text-primary">
                                    {revealed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                                  </button>
                                </div>
                              ) : v.value}
                            </td>
                            <td className="px-3 py-2">
                              <span className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${
                                v.type === 'secret' ? 'bg-warning/15 text-warning' : 'bg-muted text-muted-foreground'
                              }`}>
                                {v.type}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-muted-foreground">{v.scope}</td>
                            <td className="px-3 py-2 text-right">
                              <button type="button" aria-label="Variable row actions" className="rounded p-1 text-muted-foreground hover:bg-muted">
                                <MoreHorizontal className="size-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'credentials' && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Pre-seeded QA accounts for automated login fixtures</span>
                  <Button type="button" size="sm" className="h-7 text-xs">
                    <UserPlus className="size-3.5" />
                    Add Credential
                  </Button>
                </div>

                <div className="overflow-hidden rounded-lg border border-border bg-card">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-medium">Role</th>
                        <th className="px-3 py-2 font-medium">Username</th>
                        <th className="px-3 py-2 font-medium">Password</th>
                        <th className="px-3 py-2 text-right font-medium">Last Used</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {selected.credentials.map((cred) => (
                        <tr key={cred.id}>
                          <td className="px-3 py-2 font-medium">{cred.role}</td>
                          <td className="px-3 py-2 font-mono text-[11px]">{cred.username}</td>
                          <td className="px-3 py-2 font-mono text-[11px]">••••••••••••</td>
                          <td className="px-3 py-2 text-right font-mono text-[11px] text-muted-foreground tabular-nums">{cred.lastUsed}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'browsers' && (
              <div className="flex max-w-2xl flex-col gap-5 text-xs">
                <div>
                  <h3 className="mb-2 text-sm font-semibold">Target Browser Engines</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Chromium', 'Firefox', 'WebKit'] as const).map((b) => {
                      const checked = selected.browsers.includes(b);
                      return (
                        <label key={b} className="flex cursor-pointer items-center gap-2 rounded border border-border bg-card p-2.5 font-medium">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => updateSelected({
                              browsers: e.target.checked ? [...selected.browsers, b] : selected.browsers.filter((x) => x !== b),
                            })}
                            className="size-3.5 accent-primary"
                          />
                          <span>{b}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-semibold">Device Preset Grid</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { name: 'Desktop 1440', dims: '1440 × 900' },
                      { name: 'Tablet 768', dims: '768 × 1024' },
                      { name: 'Mobile 375', dims: '375 × 812' },
                    ] as const).map((d) => {
                      const checked = selected.devices.includes(d.name);
                      return (
                        <label key={d.name} className={`flex cursor-pointer flex-col gap-1 rounded border p-2.5 ${checked ? 'border-primary bg-primary/5' : 'border-border bg-card'}`}>
                          <div className="flex items-center justify-between font-medium">
                            <span>{d.name}</span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => updateSelected({
                                devices: e.target.checked ? [...selected.devices, d.name] : selected.devices.filter((x) => x !== d.name),
                              })}
                              className="size-3.5 accent-primary"
                            />
                          </div>
                          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{d.dims}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border bg-card p-3.5">
                  <div>
                    <div className="font-medium">Execution Mode</div>
                    <div className="text-muted-foreground">Run headless in CI or headed for local Aside Browser debugging</div>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={selected.headless}
                      onChange={(e) => updateSelected({ headless: e.target.checked })}
                      className="size-3.5 accent-primary"
                    />
                    <span>Headless</span>
                  </label>
                </div>
              </div>
            )}

            {activeTab === 'hooks' && (
              <div className="flex max-w-3xl flex-col gap-4 text-xs">
                <label className="flex flex-col gap-1">
                  <span className="font-medium">Global Setup Hook (beforeAll)</span>
                  <textarea
                    rows={5}
                    value={selected.setupHook}
                    onChange={(e) => updateSelected({ setupHook: e.target.value })}
                    className="rounded-md border border-input bg-card p-2.5 font-mono text-[11px] outline-none focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-medium">Global Teardown Hook (afterAll)</span>
                  <textarea
                    rows={4}
                    value={selected.teardownHook}
                    onChange={(e) => updateSelected({ teardownHook: e.target.value })}
                    className="rounded-md border border-input bg-card p-2.5 font-mono text-[11px] outline-none focus:border-primary"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Sticky Bottom Action Bar */}
          <footer className="flex h-12 shrink-0 items-center justify-between gap-3 border-t border-border bg-card px-5">
            <div className={`flex items-center gap-2 text-xs font-medium ${dirty ? 'text-warning' : 'text-success'}`}>
              <span className={`size-2 rounded-full ${dirty ? 'bg-warning' : 'bg-success'}`} aria-hidden="true" />
              <span>{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => { setEnvs(initialEnvironments); setDirty(false); }}>
                Discard
              </Button>
              <Button type="button" size="sm" onClick={() => setDirty(false)}>
                Save Changes
              </Button>
            </div>
          </footer>
        </section>
      </div>
    </AppShell>
  );
}
