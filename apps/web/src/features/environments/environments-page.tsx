import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Lock,
  Plus,
  Search,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import {
  BROWSERS,
  useCreateEnvironment,
  useDeleteEnvironment,
  useEnvironments,
  useRevealVariable,
  useTestConnection,
  useUpdateEnvironment,
  type ConnectionStatus,
  type Environment,
  type EnvironmentCredential,
  type EnvironmentInput,
  type EnvironmentVariable,
  type VariableType,
} from './environments-api';

const tabs = [
  { id: 'general', label: 'General' },
  { id: 'variables', label: 'Variables' },
  { id: 'credentials', label: 'Credentials' },
  { id: 'browsers', label: 'Browsers & Devices' },
  { id: 'hooks', label: 'Hooks' },
] as const;

type TabId = (typeof tabs)[number]['id'];

const SECRET_MASK = '••••••••••••';

const DEVICE_PRESETS = [
  { name: 'Desktop 1440', dims: '1440 × 900' },
  { name: 'Tablet 768', dims: '768 × 1024' },
  { name: 'Mobile 375', dims: '375 × 812' },
] as const;

const statusDot = (status: ConnectionStatus | null) =>
  status === 'Online'
    ? 'bg-success'
    : status === 'Degraded'
      ? 'bg-warning'
      : status === 'Offline'
        ? 'bg-destructive'
        : 'bg-muted-foreground';

const connectionBadge = (status: ConnectionStatus | null) =>
  status === 'Online'
    ? 'bg-success/15 text-success'
    : status === 'Degraded'
      ? 'bg-warning/15 text-warning'
      : status === 'Offline'
        ? 'bg-destructive/15 text-destructive'
        : 'bg-muted text-muted-foreground';

const tagClass = (tag: string) => {
  if (tag === 'Default') return 'bg-primary/10 text-primary';
  if (tag === 'Protected') return 'bg-warning/15 text-warning';
  return 'bg-muted text-muted-foreground';
};

const formatCheckedAt = (value: string | null) => {
  if (!value) return 'Belum dicek';
  return `Diperiksa ${new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))}`;
};

const formatLastUsed = (value: string | null) => {
  if (!value) return 'Belum dipakai';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
};

const toInput = (draft: Environment): EnvironmentInput => ({
  name: draft.name,
  url: draft.url,
  description: draft.description,
  tag: draft.tag,
  stepTimeout: draft.stepTimeout,
  navTimeout: draft.navTimeout,
  retries: draft.retries,
  browsers: draft.browsers,
  devices: draft.devices,
  headless: draft.headless,
  setupHook: draft.setupHook,
  teardownHook: draft.teardownHook,
  variables: draft.variables.map((variable) => ({
    key: variable.key,
    value: variable.value,
    type: variable.type,
    scope: variable.scope,
  })),
  credentials: draft.credentials.map((credential) => ({
    id: credential.id.startsWith('local-') ? undefined : credential.id,
    role: credential.role,
    username: credential.username,
    password:
      credential.password ||
      (credential.id.startsWith('local-') ? '' : SECRET_MASK),
  })),
});

export function EnvironmentsPage() {
  const {
    data: environments = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useEnvironments();
  const createEnvironment = useCreateEnvironment();
  const updateEnvironment = useUpdateEnvironment();
  const deleteEnvironment = useDeleteEnvironment();
  const testConnection = useTestConnection();
  const revealVariable = useRevealVariable();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Environment | null>(null);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<TabId>('general');
  const [dirty, setDirty] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [connection, setConnection] = useState<{
    status: ConnectionStatus;
    statusText: string;
    latencyMs: number | null;
    checkedAt: string;
  } | null>(null);

  const selected = useMemo(
    () => environments.find((env) => env.id === selectedId) ?? environments[0] ?? null,
    [environments, selectedId],
  );

  useEffect(() => {
    if (!dirty) {
      setDraft(selected ? structuredClone(selected) : null);
    }
  }, [selected, dirty]);

  const q = search.trim().toLowerCase();
  const filtered = environments.filter(
    (env) => !q || `${env.name} ${env.url} ${env.tag}`.toLowerCase().includes(q),
  );

  const selectEnvironment = (id: string) => {
    if (dirty && !window.confirm('Buang perubahan yang belum disimpan?')) return;
    setSelectedId(id);
    setDirty(false);
    setActiveTab('general');
    setRevealed({});
    setConnection(null);
  };

  const updateDraft = (patch: Partial<Environment>) => {
    setDirty(true);
    setDraft((current) => (current ? { ...current, ...patch } : current));
  };

  const updateVariable = (id: string, patch: Partial<EnvironmentVariable>) => {
    if (!draft) return;
    updateDraft({
      variables: draft.variables.map((variable) =>
        variable.id === id ? { ...variable, ...patch } : variable,
      ),
    });
  };

  const addVariable = () => {
    if (!draft) return;
    updateDraft({
      variables: [
        ...draft.variables,
        {
          id: `local-${crypto.randomUUID()}`,
          key: `NEW_VAR_${draft.variables.length + 1}`,
          value: '',
          type: 'plain',
          scope: 'Global',
        },
      ],
    });
  };

  const removeVariable = (id: string) => {
    if (!draft) return;
    updateDraft({ variables: draft.variables.filter((variable) => variable.id !== id) });
  };

  const updateCredential = (
    id: string,
    patch: Partial<EnvironmentCredential>,
  ) => {
    if (!draft) return;
    updateDraft({
      credentials: draft.credentials.map((credential) =>
        credential.id === id ? { ...credential, ...patch } : credential,
      ),
    });
  };

  const addCredential = () => {
    if (!draft) return;
    updateDraft({
      credentials: [
        ...draft.credentials,
        {
          id: `local-${crypto.randomUUID()}`,
          role: 'New Role',
          username: 'qa@example.test',
          password: '',
          lastUsed: null,
        },
      ],
    });
  };

  const removeCredential = (id: string) => {
    if (!draft) return;
    updateDraft({
      credentials: draft.credentials.filter((credential) => credential.id !== id),
    });
  };

  const addEnvironment = () => {
    createEnvironment.mutate(
      {
        name: `Custom Env ${environments.length + 1}`,
        url: 'https://example.test',
      },
      {
        onSuccess: (created) => {
          setSelectedId(created.id);
          setDirty(false);
          setActiveTab('general');
        },
      },
    );
  };

  const save = () => {
    if (!draft) return;
    updateEnvironment.mutate(
      { id: draft.id, input: toInput(draft) },
      {
        onSuccess: (saved) => {
          setDraft(structuredClone(saved));
          setDirty(false);
        },
      },
    );
  };

  const discard = () => {
    if (!selected) return;
    setDraft(structuredClone(selected));
    setDirty(false);
    setRevealed({});
    setConnection(null);
  };

  const removeEnvironment = () => {
    if (!draft) return;
    if (!window.confirm(`Hapus environment "${draft.name}"?`)) return;

    deleteEnvironment.mutate(draft.id, {
      onSuccess: () => {
        setSelectedId(null);
        setDirty(false);
      },
    });
  };

  const checkConnection = () => {
    if (!draft) return;
    testConnection.mutate(draft.id, {
      onSuccess: (result) => setConnection(result),
    });
  };

  const toggleReveal = (variable: EnvironmentVariable) => {
    if (variable.type !== 'secret' || variable.id.startsWith('local-')) return;

    if (revealed[variable.id]) {
      setRevealed((current) => {
        const next = { ...current };
        delete next[variable.id];
        return next;
      });
      return;
    }

    if (!draft) return;
    revealVariable.mutate(
      { environmentId: draft.id, variableId: variable.id },
      {
        onSuccess: (result) =>
          setRevealed((current) => ({ ...current, [result.id]: result.value })),
      },
    );
  };

  const hasInvalidCredential =
    draft?.credentials.some(
      (credential) => credential.id.startsWith('local-') && !credential.password,
    ) ?? false;

  const effectiveConnection = connection ?? {
    status: draft?.lastStatus ?? null,
    statusText: draft?.lastStatusText ?? 'Belum dicek',
    latencyMs: draft?.lastLatencyMs ?? null,
    checkedAt: draft?.lastCheckedAt ?? '',
  };

  return (
    <AppShell pageTitle="Environments">
      <div className="-m-4 flex h-[calc(100vh-4.75rem)] flex-col overflow-hidden md:flex-row sm:-m-5">
        <aside
          aria-label="Environments list"
          className="flex w-full shrink-0 flex-col border-b border-border bg-card md:w-[320px] md:border-b-0 md:border-r"
        >
          <div className="flex flex-col gap-2.5 border-b border-border p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-base font-semibold">Environments</h1>
              <Button
                type="button"
                size="sm"
                className="h-7 px-2.5 text-[11px]"
                disabled={createEnvironment.isPending}
                onClick={addEnvironment}
              >
                + New Environment
              </Button>
            </div>

            <div className="flex items-center gap-1.5 rounded border border-input bg-muted/40 px-2.5 py-1.5">
              <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <input
                aria-label="Search environments"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search environments..."
                className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
              />
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-2.5">
            {isLoading && (
              <p className="p-2 text-xs text-muted-foreground">Memuat environment...</p>
            )}
            {isError && (
              <div className="flex flex-col gap-2 p-2 text-xs text-destructive">
                <span>Gagal memuat: {error.message}</span>
                <Button type="button" size="sm" variant="outline" onClick={() => void refetch()}>
                  Coba lagi
                </Button>
              </div>
            )}
            {!isLoading && !isError && filtered.length === 0 && (
              <p className="p-2 text-xs text-muted-foreground">
                {environments.length === 0
                  ? 'Belum ada environment. Buat yang pertama.'
                  : 'Tidak ada environment yang cocok.'}
              </p>
            )}

            {filtered.map((env) => {
              const active = env.id === selected?.id;
              return (
                <button
                  key={env.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectEnvironment(env.id)}
                  className={`flex w-full flex-col gap-1.5 rounded-md border p-2.5 text-left transition-colors ${
                    active
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-card hover:border-primary/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`size-2 shrink-0 rounded-full ${statusDot(env.lastStatus)}`}
                        title={env.lastStatus ?? 'Belum dicek'}
                      />
                      <span className="truncate text-xs font-semibold">{env.name}</span>
                    </div>
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${tagClass(env.tag)}`}>
                      {env.tag}
                    </span>
                  </div>
                  <div className="truncate font-mono text-[11px] text-muted-foreground">{env.url}</div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                    <span>{env.lastStatusText ?? 'Belum dicek'}</span>
                    <span>{formatCheckedAt(env.lastCheckedAt)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        <section
          aria-label="Environment configuration"
          className="flex min-w-0 flex-1 flex-col overflow-hidden"
        >
          {!draft ? (
            <div className="flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
              {isLoading ? 'Memuat...' : 'Pilih atau buat environment untuk mulai.'}
            </div>
          ) : (
            <>
              <div className="flex shrink-0 flex-col gap-2 border-b border-border bg-card px-5 pt-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`size-2.5 shrink-0 rounded-full ${statusDot(draft.lastStatus)}`}
                      aria-hidden="true"
                    />
                    <h2 className="truncate text-lg font-semibold">{draft.name}</h2>
                    <span className={`rounded px-2 py-0.5 text-[11px] font-medium ${tagClass(draft.tag)}`}>
                      {draft.tag}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">{draft.url}</span>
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
                        activeTab === tab.id
                          ? 'border-primary text-primary'
                          : 'border-transparent text-muted-foreground hover:text-foreground'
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
                          value={draft.name}
                          onChange={(event) => updateDraft({ name: event.target.value })}
                          className="h-9 rounded-md border border-input bg-card px-2.5 text-xs outline-none focus:border-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-xs font-medium">Base URL</span>
                        <input
                          type="url"
                          value={draft.url}
                          onChange={(event) => updateDraft({ url: event.target.value })}
                          className="h-9 rounded-md border border-input bg-card px-2.5 font-mono text-xs outline-none focus:border-primary"
                        />
                      </label>
                    </div>

                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-medium">Description</span>
                      <textarea
                        rows={2}
                        value={draft.description}
                        onChange={(event) => updateDraft({ description: event.target.value })}
                        className="rounded-md border border-input bg-card px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                      />
                    </label>

                    <label className="flex max-w-xs flex-col gap-1">
                      <span className="text-xs font-medium">Tag</span>
                      <input
                        value={draft.tag}
                        onChange={(event) => updateDraft({ tag: event.target.value })}
                        className="h-9 rounded-md border border-input bg-card px-2.5 text-xs outline-none focus:border-primary"
                      />
                    </label>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <label className="flex flex-col gap-1">
                        <span className="text-xs font-medium">Step Timeout (ms)</span>
                        <input
                          type="number"
                          value={draft.stepTimeout}
                          onChange={(event) => updateDraft({ stepTimeout: Number(event.target.value) })}
                          className="h-9 rounded-md border border-input bg-card px-2.5 font-mono text-xs tabular-nums outline-none focus:border-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-xs font-medium">Navigation Timeout (ms)</span>
                        <input
                          type="number"
                          value={draft.navTimeout}
                          onChange={(event) => updateDraft({ navTimeout: Number(event.target.value) })}
                          className="h-9 rounded-md border border-input bg-card px-2.5 font-mono text-xs tabular-nums outline-none focus:border-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-xs font-medium">Retry Count</span>
                        <input
                          type="number"
                          min={0}
                          max={5}
                          value={draft.retries}
                          onChange={(event) => updateDraft({ retries: Number(event.target.value) })}
                          className="h-9 rounded-md border border-input bg-card px-2.5 font-mono text-xs tabular-nums outline-none focus:border-primary"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3.5">
                      <div className="flex items-center gap-2.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={testConnection.isPending}
                          onClick={checkConnection}
                        >
                          <Activity className="size-4" />
                          {testConnection.isPending ? 'Mengecek...' : 'Test Connection'}
                        </Button>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] tabular-nums ${connectionBadge(effectiveConnection.status)}`}
                        >
                          <CheckCircle2 className="size-3.5" />
                          <span>{effectiveConnection.statusText}</span>
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {effectiveConnection.checkedAt
                          ? formatCheckedAt(effectiveConnection.checkedAt)
                          : 'TLS 1.3 verified'}
                      </span>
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
                      <span className="text-xs font-medium text-muted-foreground">
                        {draft.variables.length} environment variables
                      </span>
                      <div className="flex items-center gap-2">
                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs" disabled title="Belum tersedia">
                          <Upload className="size-3.5" />
                          Import .env
                        </Button>
                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs" disabled title="Belum tersedia">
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
                          {draft.variables.map((variable) => {
                            const revealedValue = revealed[variable.id];
                            const canReveal =
                              variable.type === 'secret' && !variable.id.startsWith('local-');
                            return (
                              <tr key={variable.id}>
                                <td className="px-3 py-2">
                                  <input
                                    value={variable.key}
                                    onChange={(event) => updateVariable(variable.id, { key: event.target.value })}
                                    className="h-7 w-full rounded border border-input bg-background px-2 font-mono text-[11px] outline-none focus:border-primary"
                                  />
                                </td>
                                <td className="px-3 py-2">
                                  <div className="flex items-center gap-2">
                                    <input
                                      type={variable.type === 'secret' && !revealedValue ? 'password' : 'text'}
                                      value={revealedValue ?? variable.value}
                                      onChange={(event) => updateVariable(variable.id, { value: event.target.value })}
                                      placeholder={variable.type === 'secret' ? SECRET_MASK : 'value'}
                                      className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-2 font-mono text-[11px] outline-none focus:border-primary"
                                    />
                                    {canReveal && (
                                      <button
                                        type="button"
                                        aria-label="Reveal secret"
                                        onClick={() => toggleReveal(variable)}
                                        className="text-muted-foreground hover:text-primary"
                                      >
                                        {revealedValue ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="px-3 py-2">
                                  <select
                                    value={variable.type}
                                    onChange={(event) =>
                                      updateVariable(variable.id, { type: event.target.value as VariableType })
                                    }
                                    className="h-7 rounded border border-input bg-background px-1.5 font-mono text-[11px] outline-none focus:border-primary"
                                  >
                                    <option value="plain">plain</option>
                                    <option value="secret">secret</option>
                                  </select>
                                </td>
                                <td className="px-3 py-2">
                                  <input
                                    value={variable.scope}
                                    onChange={(event) => updateVariable(variable.id, { scope: event.target.value })}
                                    className="h-7 w-full rounded border border-input bg-background px-2 text-[11px] outline-none focus:border-primary"
                                  />
                                </td>
                                <td className="px-3 py-2 text-right">
                                  <button
                                    type="button"
                                    aria-label="Hapus variable"
                                    onClick={() => removeVariable(variable.id)}
                                    className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                                  >
                                    <Trash2 className="size-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                          {draft.variables.length === 0 && (
                            <tr>
                              <td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">
                                Belum ada variable.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {activeTab === 'credentials' && (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        Pre-seeded QA accounts for automated login fixtures
                      </span>
                      <Button type="button" size="sm" className="h-7 text-xs" onClick={addCredential}>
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
                            <th className="px-3 py-2 font-medium">Last Used</th>
                            <th className="px-3 py-2 text-right font-medium">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {draft.credentials.map((credential) => (
                            <tr key={credential.id}>
                              <td className="px-3 py-2">
                                <input
                                  value={credential.role}
                                  onChange={(event) => updateCredential(credential.id, { role: event.target.value })}
                                  className="h-7 w-full rounded border border-input bg-background px-2 text-[11px] outline-none focus:border-primary"
                                />
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  value={credential.username}
                                  onChange={(event) => updateCredential(credential.id, { username: event.target.value })}
                                  className="h-7 w-full rounded border border-input bg-background px-2 font-mono text-[11px] outline-none focus:border-primary"
                                />
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  type="password"
                                  value={credential.password === SECRET_MASK ? '' : credential.password}
                                  placeholder={credential.password === SECRET_MASK ? SECRET_MASK : 'password'}
                                  onChange={(event) => updateCredential(credential.id, { password: event.target.value })}
                                  className="h-7 w-full rounded border border-input bg-background px-2 font-mono text-[11px] outline-none focus:border-primary"
                                />
                              </td>
                              <td className="px-3 py-2 font-mono text-[11px] text-muted-foreground tabular-nums">
                                {formatLastUsed(credential.lastUsed)}
                              </td>
                              <td className="px-3 py-2 text-right">
                                <button
                                  type="button"
                                  aria-label="Hapus credential"
                                  onClick={() => removeCredential(credential.id)}
                                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                          {draft.credentials.length === 0 && (
                            <tr>
                              <td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">
                                Belum ada credential.
                              </td>
                            </tr>
                          )}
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
                        {BROWSERS.map((browser) => {
                          const checked = draft.browsers.includes(browser);
                          return (
                            <label key={browser} className="flex cursor-pointer items-center gap-2 rounded border border-border bg-card p-2.5 font-medium">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(event) =>
                                  updateDraft({
                                    browsers: event.target.checked
                                      ? [...draft.browsers, browser]
                                      : draft.browsers.filter((item) => item !== browser),
                                  })
                                }
                                className="size-3.5 accent-primary"
                              />
                              <span>{browser}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-2 text-sm font-semibold">Device Preset Grid</h3>
                      <div className="grid grid-cols-3 gap-2">
                        {DEVICE_PRESETS.map((device) => {
                          const checked = draft.devices.includes(device.name);
                          return (
                            <label key={device.name} className={`flex cursor-pointer flex-col gap-1 rounded border p-2.5 ${checked ? 'border-primary bg-primary/5' : 'border-border bg-card'}`}>
                              <div className="flex items-center justify-between font-medium">
                                <span>{device.name}</span>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(event) =>
                                    updateDraft({
                                      devices: event.target.checked
                                        ? [...draft.devices, device.name]
                                        : draft.devices.filter((item) => item !== device.name),
                                    })
                                  }
                                  className="size-3.5 accent-primary"
                                />
                              </div>
                              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{device.dims}</span>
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
                          checked={draft.headless}
                          onChange={(event) => updateDraft({ headless: event.target.checked })}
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
                        value={draft.setupHook}
                        onChange={(event) => updateDraft({ setupHook: event.target.value })}
                        className="rounded-md border border-input bg-card p-2.5 font-mono text-[11px] outline-none focus:border-primary"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-medium">Global Teardown Hook (afterAll)</span>
                      <textarea
                        rows={4}
                        value={draft.teardownHook}
                        onChange={(event) => updateDraft({ teardownHook: event.target.value })}
                        className="rounded-md border border-input bg-card p-2.5 font-mono text-[11px] outline-none focus:border-primary"
                      />
                    </label>
                  </div>
                )}
              </div>

              <footer className="flex h-12 shrink-0 items-center justify-between gap-3 border-t border-border bg-card px-5">
                <div className={`flex items-center gap-2 text-xs font-medium ${dirty ? 'text-warning' : 'text-success'}`}>
                  <span className={`size-2 rounded-full ${dirty ? 'bg-warning' : 'bg-success'}`} aria-hidden="true" />
                  <span>{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
                  {hasInvalidCredential && (
                    <span className="text-destructive">Password credential baru wajib diisi.</span>
                  )}
                  {updateEnvironment.isError && (
                    <span className="text-destructive">{updateEnvironment.error.message}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label="Hapus environment"
                    disabled={deleteEnvironment.isPending}
                    onClick={removeEnvironment}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={discard} disabled={!dirty}>
                    Discard
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={save}
                    disabled={!dirty || updateEnvironment.isPending || hasInvalidCredential}
                  >
                    {updateEnvironment.isPending ? 'Menyimpan...' : 'Save Changes'}
                  </Button>
                </div>
              </footer>
            </>
          )}
        </section>
      </div>
    </AppShell>
  );
}
