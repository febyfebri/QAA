import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  CalendarClock,
  ChevronDown,
  FolderPlus,
  Plus,
  SlidersHorizontal,
  UserRound,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export type SuiteEnvironment = 'Local' | 'Development' | 'Staging' | 'Production';
export type SuiteBrowser = 'Chromium' | 'Firefox' | 'WebKit';
export type CreateSuiteMode = 'create' | 'draft';

export interface CreateSuiteValues {
  name: string;
  description: string;
  parentSuiteId: string | null;
  owner: string;
  tags: string[];
  defaultEnvironment: SuiteEnvironment;
  browsers: SuiteBrowser[];
  runMode: 'sequential' | 'parallel';
  maxWorkers: number;
  retryCount: number;
  timeoutSeconds: number;
  stopOnFailure: boolean;
  runOnSchedule: boolean;
  cronPreset: string;
  timezone: string;
  cronExpression: string;
  notifyOnFailure: boolean;
  slackChannel: string;
  emailRecipients: string;
}

const environments: { value: SuiteEnvironment; dot: string }[] = [
  { value: 'Local', dot: 'bg-muted-foreground' },
  { value: 'Development', dot: 'bg-primary' },
  { value: 'Staging', dot: 'bg-warning' },
  { value: 'Production', dot: 'bg-success' },
];

const browsers: SuiteBrowser[] = ['Chromium', 'Firefox', 'WebKit'];

const owners = [
  { value: 'Sarah Kim', initials: 'SK', role: 'QA Lead' },
  { value: 'Marcus Chen', initials: 'MC', role: 'Staff SDET' },
  { value: 'Elena Rostova', initials: 'ER', role: 'Release Eng' },
  { value: 'David Park', initials: 'DP', role: 'Frontend QA' },
];

const presetMap = {
  hourly: { expr: '0 * * * *', label: 'Every hour at :00' },
  daily: { expr: '0 2 * * *', label: 'Every day at 02:00' },
  weekly: { expr: '0 2 * * 1', label: 'Every Monday at 02:00' },
} as const;

type CronPreset = keyof typeof presetMap | 'custom';

const selectClass =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30';
const textareaClass =
  'min-h-16 w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

function Toggle({ checked, onChange, label, description }: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block text-xs font-medium">{label}</span>
        <span className="block text-[11px] text-muted-foreground">{description}</span>
      </span>
      <span className="relative inline-flex shrink-0 items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="peer sr-only"
        />
        <span className="h-5 w-9 rounded-full bg-muted transition-colors peer-checked:bg-primary" />
        <span className="absolute left-0.5 top-0.5 size-4 rounded-full bg-background shadow-sm transition-transform peer-checked:translate-x-4" />
      </span>
    </label>
  );
}

function Section({ icon: Icon, title, children, defaultOpen = true }: {
  icon: typeof Bell;
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen} className="group rounded-lg border bg-muted/20">
      <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-xs font-semibold hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <Icon className="size-4 text-primary" aria-hidden="true" />
          {title}
        </span>
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="flex flex-col gap-3 border-t px-3 pb-3 pt-3">{children}</div>
    </details>
  );
}

export function CreateSuiteDialog({ open, onOpenChange, onCreate, parentSuiteOptions }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (values: CreateSuiteValues, mode: CreateSuiteMode) => boolean | Promise<boolean>;
  parentSuiteOptions: { value: string; label: string }[];
}) {
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [parentSuiteId, setParentSuiteId] = useState<string | null>(null);
  const [owner, setOwner] = useState(owners[0].value);
  const [tags, setTags] = useState<string[]>(['@checkout', '@payments', '@critical']);
  const [tagInput, setTagInput] = useState('');
  const [defaultEnvironment, setDefaultEnvironment] = useState<SuiteEnvironment>('Staging');
  const [selectedBrowsers, setSelectedBrowsers] = useState<SuiteBrowser[]>(['Chromium', 'Firefox']);
  const [runMode, setRunMode] = useState<'sequential' | 'parallel'>('parallel');
  const [maxWorkers, setMaxWorkers] = useState(4);
  const [retryCount, setRetryCount] = useState(2);
  const [timeoutSeconds, setTimeoutSeconds] = useState(120);
  const [stopOnFailure, setStopOnFailure] = useState(false);
  const [runOnSchedule, setRunOnSchedule] = useState(true);
  const [cronPreset, setCronPreset] = useState<CronPreset>('daily');
  const [timezone, setTimezone] = useState('America/Los_Angeles');
  const [cronExpression, setCronExpression] = useState<string>(presetMap.daily.expr);
  const [notifyOnFailure, setNotifyOnFailure] = useState(true);
  const [slackChannel, setSlackChannel] = useState('#qa-alerts');
  const [emailRecipients, setEmailRecipients] = useState('qa-team@acme.io, sarah.kim@acme.io');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      previouslyFocused?.focus();
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  const isDark = Boolean(document.querySelector('.dark'));
  const close = () => onOpenChange(false);
  const nameError = nameTouched && name.trim().length < 3;
  const ownerOption = owners.find((option) => option.value === owner) ?? owners[0];
  const matchedPreset = Object.entries(presetMap).find(([, preset]) => preset.expr === cronExpression.trim());
  const cronPreview = matchedPreset
    ? matchedPreset[1].label
    : `Custom schedule (${cronExpression.trim() || '* * * * *'})`;

  const addTag = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const normalized = clean.startsWith('@') ? clean : `@${clean}`;
    setTags((current) => current.includes(normalized) ? current : [...current, normalized]);
  };

  const addTagFromInput = () => {
    addTag(tagInput);
    setTagInput('');
  };

  const onTagKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTagFromInput();
    }
  };

  const toggleBrowser = (browser: SuiteBrowser, checked: boolean) => {
    setSelectedBrowsers((current) => checked
      ? [...current, browser]
      : current.filter((item) => item !== browser));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void commit('create');
  };

  const commit = async (mode: CreateSuiteMode): Promise<void> => {
    setNameTouched(true);
    if (name.trim().length < 3) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const saved = await onCreate({
        name: name.trim(),
      description: description.trim(),
      parentSuiteId,
      owner,
      tags,
      defaultEnvironment,
      browsers: selectedBrowsers,
      runMode,
      maxWorkers,
      retryCount,
      timeoutSeconds,
      stopOnFailure,
      runOnSchedule,
      cronPreset,
      timezone,
      cronExpression,
      notifyOnFailure,
      slackChannel,
        emailRecipients,
      }, mode);
      if (saved) {
        onOpenChange(false);
      } else {
        setSubmitError('Gagal menyimpan test suite. Coba lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className={isDark ? 'dark' : ''}>
      <div
        className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 px-4 py-6 backdrop-blur-[1px]"
        onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-suite-title"
          aria-describedby="create-suite-subtitle"
          className="flex max-h-[calc(100vh-3rem)] w-full max-w-[640px] flex-col rounded-lg border bg-popover text-popover-foreground shadow-2xl"
        >
          <header className="flex shrink-0 items-start justify-between gap-4 border-b px-6 py-4">
            <div className="flex min-w-0 items-start gap-3">
              <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded bg-primary/10 text-primary">
                <FolderPlus className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id="create-suite-title" className="text-base font-semibold leading-[22px]">Create Test Suite</h2>
                <p id="create-suite-subtitle" className="mt-0.5 text-xs text-muted-foreground">Group related test cases to run together</p>
              </div>
            </div>
            <Button ref={closeButton} type="button" variant="ghost" size="icon-sm" aria-label="Close modal" onClick={close}>
              <X className="size-5" />
            </Button>
          </header>

          <form id="create-suite-form" onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="suite-name" className="text-xs font-medium">
                    Suite name <span className="text-destructive" aria-hidden="true">*</span>
                  </label>
                  <span className="text-[11px] text-muted-foreground">Required</span>
                </div>
                <input
                  id="suite-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  onBlur={() => setNameTouched(true)}
                  aria-required="true"
                  aria-invalid={nameError}
                  aria-describedby={nameError ? 'suite-name-error' : undefined}
                  placeholder="e.g. Checkout & Payments E2E"
                  className={`h-8 w-full rounded-lg border bg-transparent px-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-3 dark:bg-input/30 ${
                    nameError ? 'border-destructive focus-visible:ring-destructive/20' : 'border-input focus-visible:border-ring focus-visible:ring-ring/50'
                  }`}
                />
                {nameError && (
                  <p id="suite-name-error" role="alert" className="flex items-center gap-1.5 text-[11px] text-destructive">
                    <X className="size-3.5 shrink-0" aria-hidden="true" />
                    Suite name is required (minimum 3 characters).
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="suite-description" className="text-xs font-medium">Description</label>
                  <span className="text-[11px] text-muted-foreground">Optional</span>
                </div>
                <textarea
                  id="suite-description"
                  rows={2}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe the user journeys, release gates, or coverage scope for this suite..."
                  className={textareaClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="parent-suite" className="text-xs font-medium">Parent suite</label>
                  <select id="parent-suite" value={parentSuiteId ?? 'none'} onChange={(event) => setParentSuiteId(event.target.value === 'none' ? null : event.target.value)} className={selectClass}>
                    {parentSuiteOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="suite-owner" className="text-xs font-medium">Owner</label>
                  <div className="flex h-8 items-center rounded-lg border border-input bg-transparent pl-1.5 pr-2 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
                    <span className="mr-2 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground" aria-hidden="true">
                      {ownerOption.initials}
                    </span>
                    <UserRound className="mr-1 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <select id="suite-owner" value={owner} onChange={(event) => setOwner(event.target.value)} className="h-full w-full min-w-0 border-0 bg-transparent p-0 text-sm outline-none">
                      {owners.map((option) => <option key={option.value} value={option.value}>{option.value} ({option.role})</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="tag-input" className="text-xs font-medium">Tags</label>
                  <span className="text-[11px] text-muted-foreground">Press Enter to add</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-input bg-transparent px-2 py-1.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
                  {tags.map((tag) => (
                    <span key={tag} className="inline-flex items-center gap-1 rounded-sm bg-primary/10 px-2 py-0.5 font-mono text-[11px] text-primary">
                      {tag}
                      <button type="button" onClick={() => setTags((current) => current.filter((item) => item !== tag))} className="hover:opacity-70" aria-label={`Remove ${tag} tag`}>
                        <X className="size-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                  <input
                    id="tag-input"
                    value={tagInput}
                    onChange={(event) => setTagInput(event.target.value)}
                    onKeyDown={onTagKeyDown}
                    onBlur={addTagFromInput}
                    placeholder="Add tag..."
                    className="min-w-[110px] flex-1 bg-transparent p-0.5 font-mono text-[11px] outline-none placeholder:text-muted-foreground"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-muted-foreground">Suggestions:</span>
                  {['@smoke', '@regression', '@mobile'].map((tag) => (
                    <button key={tag} type="button" onClick={() => addTag(tag)} className="rounded-sm border px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                      + {tag}
                    </button>
                  ))}
                </div>
              </div>

              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1 text-xs font-medium">Default environment</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {environments.map((environment) => {
                    const checked = defaultEnvironment === environment.value;
                    return (
                      <label key={environment.value} className={`flex cursor-pointer items-center gap-2 rounded border px-2 py-2 transition-colors ${checked ? 'border-primary bg-primary/5' : 'border-border bg-muted/30 hover:bg-muted'}`}>
                        <input type="radio" name="defaultEnv" value={environment.value} checked={checked} onChange={() => setDefaultEnvironment(environment.value)} className="accent-primary" />
                        <span className={`size-2 shrink-0 rounded-full ${environment.dot}`} aria-hidden="true" />
                        <span className="truncate text-xs font-medium">{environment.value}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1 text-xs font-medium">Default browser</legend>
                <div className="grid grid-cols-3 gap-2">
                  {browsers.map((browser) => {
                    const checked = selectedBrowsers.includes(browser);
                    return (
                      <label key={browser} className={`flex cursor-pointer items-center gap-2 rounded border px-2 py-2 transition-colors ${checked ? 'border-primary bg-primary/5' : 'border-border bg-muted/30 hover:bg-muted'}`}>
                        <input type="checkbox" checked={checked} onChange={(event) => toggleBrowser(browser, event.target.checked)} className="size-3.5 rounded-sm accent-primary" />
                        <span className="text-xs font-medium">{browser}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <Section icon={SlidersHorizontal} title="Execution settings">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium">Run mode</span>
                    <div className="grid grid-cols-2 rounded border bg-muted p-0.5">
                      {(['sequential', 'parallel'] as const).map((mode) => (
                        <label key={mode} className={`cursor-pointer rounded-sm py-1 text-center text-xs capitalize transition-colors ${runMode === mode ? 'bg-background font-medium shadow-sm' : 'text-muted-foreground'}`}>
                          <input type="radio" name="runMode" value={mode} checked={runMode === mode} onChange={() => setRunMode(mode)} className="sr-only" />
                          {mode}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="max-workers" className="text-xs font-medium">Max parallel workers</label>
                    <input id="max-workers" type="number" min={1} max={32} value={maxWorkers} onChange={(event) => setMaxWorkers(Number(event.target.value))} className="h-8 rounded-lg border border-input bg-transparent px-2.5 font-mono text-xs tabular-nums outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30" />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="retry-count" className="text-xs font-medium">Retry count</label>
                    <input id="retry-count" type="number" min={0} max={5} value={retryCount} onChange={(event) => setRetryCount(Number(event.target.value))} className="h-8 rounded-lg border border-input bg-transparent px-2.5 font-mono text-xs tabular-nums outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30" />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="suite-timeout" className="text-xs font-medium">Timeout (seconds)</label>
                    <input id="suite-timeout" type="number" min={10} max={3600} value={timeoutSeconds} onChange={(event) => setTimeoutSeconds(Number(event.target.value))} className="h-8 rounded-lg border border-input bg-transparent px-2.5 font-mono text-xs tabular-nums outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30" />
                  </div>
                </div>
                <Toggle checked={stopOnFailure} onChange={setStopOnFailure} label="Stop on first failure" description="Abort remaining test cases immediately if any case fails" />
              </Section>

              <Section icon={CalendarClock} title="Schedule">
                <Toggle checked={runOnSchedule} onChange={setRunOnSchedule} label="Run on schedule" description="Trigger this suite automatically using a cron expression" />
                <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${runOnSchedule ? '' : 'pointer-events-none opacity-50'}`}>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="cron-preset" className="text-xs font-medium">Cron preset</label>
                    <select id="cron-preset" disabled={!runOnSchedule} value={cronPreset} onChange={(event) => {
                      const value = event.target.value as CronPreset;
                      setCronPreset(value);
                      if (value !== 'custom') setCronExpression(presetMap[value].expr);
                    }} className={selectClass}>
                      <option value="hourly">Hourly</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="schedule-timezone" className="text-xs font-medium">Timezone</label>
                    <select id="schedule-timezone" disabled={!runOnSchedule} value={timezone} onChange={(event) => setTimezone(event.target.value)} className={selectClass}>
                      <option value="UTC">UTC (Coordinated Universal Time)</option>
                      <option value="America/Los_Angeles">America/Los_Angeles (PT)</option>
                      <option value="America/New_York">America/New_York (ET)</option>
                      <option value="Europe/London">Europe/London (GMT/BST)</option>
                      <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                      <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label htmlFor="cron-expression" className="text-xs font-medium">Cron expression</label>
                    <div className="flex flex-wrap items-center gap-2">
                      <input id="cron-expression" disabled={!runOnSchedule} value={cronExpression} onChange={(event) => {
                        const value = event.target.value;
                        setCronExpression(value);
                        const matched = Object.entries(presetMap).find(([, preset]) => preset.expr === value.trim());
                        setCronPreset(matched ? matched[0] as CronPreset : 'custom');
                      }} className="h-8 w-44 rounded-lg border border-input bg-transparent px-2.5 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30" />
                      <span className="inline-flex items-center gap-1.5 rounded bg-primary/10 px-2.5 py-1 text-[11px] text-primary">
                        <CalendarClock className="size-3.5" aria-hidden="true" />
                        {cronPreview}
                      </span>
                    </div>
                  </div>
                </div>
              </Section>

              <Section icon={Bell} title="Notifications">
                <Toggle checked={notifyOnFailure} onChange={setNotifyOnFailure} label="Notify on failure" description="Send alerts with failure summary and trace link when a run fails" />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="slack-channel" className="text-xs font-medium">Slack channel</label>
                    <select id="slack-channel" value={slackChannel} onChange={(event) => setSlackChannel(event.target.value)} className={selectClass}>
                      <option value="#qa-alerts">#qa-alerts</option>
                      <option value="#checkout-deploys">#checkout-deploys</option>
                      <option value="#release-engineering">#release-engineering</option>
                      <option value="none">Do not post to Slack</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="email-recipients" className="text-xs font-medium">Email recipients</label>
                    <input id="email-recipients" value={emailRecipients} onChange={(event) => setEmailRecipients(event.target.value)} placeholder="Comma-separated email addresses" className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30" />
                  </div>
                </div>
              </Section>
            </div>

            <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-b border-t bg-muted/30 px-6 py-3">
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" onClick={close} disabled={submitting}>Cancel</Button>
                {submitError && <span role="alert" className="text-[11px] text-destructive">{submitError}</span>}
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={() => void commit('draft')} disabled={submitting}>Save as draft</Button>
                <Button type="submit" disabled={submitting}>
                  <Plus className="size-4" aria-hidden="true" />
                  {submitting ? 'Menyimpan...' : 'Create Suite'}
                </Button>
              </div>
            </footer>
          </form>
        </section>
      </div>
    </div>,
    document.body,
  );
}
