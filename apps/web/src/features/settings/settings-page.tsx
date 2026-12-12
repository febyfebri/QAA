import { useState } from 'react';
import { Bell, CheckCircle2, Eye, EyeOff, KeyRound, Plus, Settings, ShieldAlert } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';

type SettingsTab = 'workspace' | 'notifications' | 'tokens' | 'danger';

const navTabs: { id: SettingsTab; label: string; Icon: typeof Settings }[] = [
  { id: 'workspace', label: 'Workspace', Icon: Settings },
  { id: 'notifications', label: 'Notifications', Icon: Bell },
  { id: 'tokens', label: 'API Keys & CI', Icon: KeyRound },
  { id: 'danger', label: 'Danger Zone', Icon: ShieldAlert },
];

export function SettingsPage() {
  const [tab, setTab] = useState<SettingsTab>('workspace');
  const [projectName, setProjectName] = useState('Acme Storefront');
  const [defaultEnv, setDefaultEnv] = useState('Staging');
  const [defaultBrowser, setDefaultBrowser] = useState('Chromium');
  const [retentionDays, setRetentionDays] = useState(30);
  const [slackUrl, setSlackUrl] = useState('https://hooks.slack.com/services/T00/B00/XXXX');
  const [alertOnFail, setAlertOnFail] = useState(true);
  const [alertOnFlaky, setAlertOnFlaky] = useState(false);
  const [tokens, setTokens] = useState([
    { id: 1, name: 'GitHub Actions CI', token: 'tf_live_984a2c0e11b4', lastUsed: '1m ago' },
    { id: 2, name: 'Local CLI Runner', token: 'tf_live_441f8b9d30a7', lastUsed: '2h ago' },
  ]);
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set());
  const [saved, setSaved] = useState(false);

  const save = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <AppShell pageTitle="Settings">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
            <p className="text-xs text-muted-foreground">Manage workspace defaults, notifications, and CI API keys</p>
          </div>
          {saved && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1 text-xs font-medium text-success">
              <CheckCircle2 className="size-3.5" />
              Settings saved
            </span>
          )}
        </header>

        <div className="flex flex-col gap-4 md:flex-row">
          <nav aria-label="Settings sections" className="flex w-full shrink-0 flex-row gap-1 overflow-x-auto md:w-52 md:flex-col">
            {navTabs.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-left text-xs font-medium transition-colors ${
                  tab === id
                    ? 'bg-accent text-primary'
                    : id === 'danger'
                      ? 'text-destructive hover:bg-destructive/10'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <section className="flex-1 rounded-lg border border-border bg-card p-5 text-xs">
            {tab === 'workspace' && (
              <div className="flex max-w-xl flex-col gap-4">
                <h2 className="text-sm font-semibold">Workspace Defaults</h2>
                <label className="flex flex-col gap-1">
                  <span className="font-medium">Project Name</span>
                  <input
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="h-9 rounded-md border border-input bg-background px-2.5 outline-none focus:border-primary"
                  />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1">
                    <span className="font-medium">Default Environment</span>
                    <select
                      value={defaultEnv}
                      onChange={(e) => setDefaultEnv(e.target.value)}
                      className="h-9 rounded-md border border-input bg-background px-2.5 outline-none focus:border-primary"
                    >
                      <option>Staging</option>
                      <option>Development</option>
                      <option>Production</option>
                      <option>Local</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-medium">Default Browser</span>
                    <select
                      value={defaultBrowser}
                      onChange={(e) => setDefaultBrowser(e.target.value)}
                      className="h-9 rounded-md border border-input bg-background px-2.5 outline-none focus:border-primary"
                    >
                      <option>Chromium</option>
                      <option>Firefox</option>
                      <option>WebKit</option>
                    </select>
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-medium">Artifact Retention (days)</span>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={retentionDays}
                    onChange={(e) => setRetentionDays(Number(e.target.value))}
                    className="h-9 w-32 rounded-md border border-input bg-background px-2.5 font-mono outline-none focus:border-primary"
                  />
                </label>

                <div className="pt-2">
                  <Button type="button" size="sm" onClick={save}>Save Changes</Button>
                </div>
              </div>
            )}

            {tab === 'notifications' && (
              <div className="flex max-w-xl flex-col gap-4">
                <h2 className="text-sm font-semibold">Run Notifications</h2>
                <label className="flex flex-col gap-1">
                  <span className="font-medium">Slack Webhook URL</span>
                  <input
                    type="url"
                    value={slackUrl}
                    onChange={(e) => setSlackUrl(e.target.value)}
                    className="h-9 rounded-md border border-input bg-background px-2.5 font-mono outline-none focus:border-primary"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-md border border-border p-3">
                  <div>
                    <div className="font-medium">Alert on Run Failure</div>
                    <div className="text-muted-foreground">Send notification when any scheduled or CI run fails</div>
                  </div>
                  <input type="checkbox" checked={alertOnFail} onChange={(e) => setAlertOnFail(e.target.checked)} className="size-4 accent-primary" />
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-md border border-border p-3">
                  <div>
                    <div className="font-medium">Alert on Flaky Tests</div>
                    <div className="text-muted-foreground">Notify when a test passes only after retry</div>
                  </div>
                  <input type="checkbox" checked={alertOnFlaky} onChange={(e) => setAlertOnFlaky(e.target.checked)} className="size-4 accent-primary" />
                </label>
                <div className="pt-2">
                  <Button type="button" size="sm" onClick={save}>Save Preferences</Button>
                </div>
              </div>
            )}

            {tab === 'tokens' && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">API Keys &amp; CI Tokens</h2>
                    <p className="text-muted-foreground">Use these tokens to trigger runs from GitHub Actions or CLI</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setTokens((cur) => [
                      ...cur,
                      { id: cur.length + 1, name: `CI Token #${cur.length + 1}`, token: `tf_live_${Math.random().toString(16).slice(2, 14)}`, lastUsed: 'Never' },
                    ])}
                  >
                    <Plus className="size-3.5" />
                    Create Token
                  </Button>
                </div>

                <div className="overflow-hidden rounded-md border border-border">
                  <table className="w-full border-collapse text-left">
                    <thead className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-medium">Name</th>
                        <th className="px-3 py-2 font-medium">Token</th>
                        <th className="px-3 py-2 text-right font-medium">Last Used</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {tokens.map((t) => {
                        const isShown = revealed.has(t.id);
                        return (
                          <tr key={t.id}>
                            <td className="px-3 py-2 font-medium">{t.name}</td>
                            <td className="px-3 py-2 font-mono text-[11px]">
                              <div className="flex items-center gap-2">
                                <span>{isShown ? t.token : '••••••••••••'}</span>
                                <button
                                  type="button"
                                  aria-label="Toggle token visibility"
                                  onClick={() => setRevealed((cur) => {
                                    const next = new Set(cur);
                                    if (next.has(t.id)) next.delete(t.id); else next.add(t.id);
                                    return next;
                                  })}
                                  className="text-muted-foreground hover:text-primary"
                                >
                                  {isShown ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                                </button>
                              </div>
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-[11px] text-muted-foreground">{t.lastUsed}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'danger' && (
              <div className="flex max-w-xl flex-col gap-4">
                <h2 className="text-sm font-semibold text-destructive">Danger Zone</h2>
                <div className="flex items-center justify-between gap-4 rounded-md border border-destructive/40 bg-destructive/5 p-3.5">
                  <div>
                    <div className="font-medium">Reset Demo Workspace</div>
                    <div className="text-muted-foreground">Restore all demo test cases, runs, and environments to defaults</div>
                  </div>
                  <Button type="button" size="sm" variant="destructive" onClick={() => window.location.reload()}>
                    Reset Data
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
