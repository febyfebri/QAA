import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CircleDot, Crosshair, Globe, GripVertical,
  Library, Link2, Lock, Monitor, MoreVertical, Play, Plus,
  Smartphone, Sparkles, Tablet, Upload, X,
} from 'lucide-react';
import type {
  CreateTestCaseInput,
  TestCaseBrowser,
  TestCasePriority,
  TestCaseSettings,
  TestCaseStatus,
} from '@qa/shared';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { ApiCaseEditor } from './components/api-case-editor';
import { useTestSuites } from '@/features/test-suites/test-suites-api';
import { caseOwners } from './test-cases-data';
import { useCreateTestCase, useTestCase, useUpdateTestCase } from './test-cases-api';
import { useCreateTestCaseDraft } from './ai-draft-api';

type Step = { id: number; action: string; target: string; value: string; expected: string; enabled: boolean };

const actions = ['Navigate', 'Click', 'Type', 'Select', 'Hover', 'Assert Text', 'Assert Visible', 'Assert URL', 'Assert Count', 'Wait', 'Screenshot', 'Custom Script'];

const defaultSettings: TestCaseSettings = {
  browsers: ['Chromium'],
  viewport: '1440 x 900 (Desktop)',
  timeoutMs: 30000,
  retries: 2,
  continueOnFailure: false,
};

export function CreateTestCasePage() {
  const [params] = useSearchParams();
  const testType = params.get('type') === 'API' ? 'API' : 'UI';
  const editId = params.get('edit') ?? undefined;

  if (testType === 'API') {
    return (
      <AppShell pageTitle={editId ? 'Edit Test Case' : 'New Test Case'}>
        <ApiCaseEditor editId={editId} />
      </AppShell>
    );
  }

  return (
    <AppShell pageTitle={editId ? 'Edit Test Case' : 'New Test Case'}>
      <UiTestCaseEditor editId={editId} />
    </AppShell>
  );
}

function UiTestCaseEditor({ editId }: { editId?: string }) {
  const navigate = useNavigate();
  const { data: suites = [] } = useTestSuites();
  const { data: existing } = useTestCase(editId);
  const createTestCase = useCreateTestCase();
  const updateTestCase = useUpdateTestCase();
  const createDraft = useCreateTestCaseDraft();
  const saving = createTestCase.isPending || updateTestCase.isPending;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [suiteId, setSuiteId] = useState('');
  const [priority, setPriority] = useState<TestCasePriority>('Medium');
  const [status, setStatus] = useState<TestCaseStatus>('Draft');
  const [owner, setOwner] = useState('');
  const [jiraKey, setJiraKey] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [settings, setSettings] = useState<TestCaseSettings>(defaultSettings);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [centerTab, setCenterTab] = useState<'steps' | 'settings' | 'data' | 'preconditions'>('steps');
  const [editorMode, setEditorMode] = useState<'visual' | 'code'>('visual');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const [steps, setSteps] = useState<Step[]>([]);
  const [activeStepId, setActiveStepId] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [codePath, setCodePath] = useState('tests/run.ts');
  const [codeContent, setCodeContent] = useState('');
  const [codeFiles, setCodeFiles] = useState<{ path: string; content: string }[]>([]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiContext, setAiContext] = useState('');
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (!existing || hydrated) return;
    setTitle(existing.name);
    setDescription(existing.description);
    setSuiteId(existing.suiteId ?? '');
    setPriority(existing.priority);
    setStatus(existing.status);
    setOwner(existing.owner || 'Sarah Kim');
    setJiraKey(existing.jiraKey);
    setTags(existing.tags);
    setSettings({ ...defaultSettings, ...existing.settings });
    setSteps(existing.steps.map((step, index) => ({ id: index + 1, action: step.action, target: step.target, value: step.value, expected: step.expected, enabled: step.enabled })));
    setActiveStepId(existing.steps.length > 0 ? existing.steps.length : 1);
    setCodeFiles(existing.code.files);
    const entryFile = existing.code.files.find((file) => file.path === existing.code.entry) ?? existing.code.files[0];
    if (entryFile) {
      setCodePath(entryFile.path);
      setCodeContent(entryFile.content);
    }
    setHydrated(true);
  }, [existing, hydrated]);

  const updateStep = (id: number, patch: Partial<Step>) =>
    setSteps((current) => current.map((step) => (step.id === id ? { ...step, ...patch } : step)));

  const addStep = () => {
    const nextId = (steps.at(-1)?.id ?? 0) + 1;
    setSteps((current) => [...current, { id: nextId, action: 'Click', target: '', value: '', expected: '', enabled: true }]);
    setActiveStepId(nextId);
  };

  const addTag = () => {
    const value = tagInput.trim();
    if (!value) return;
    const tag = value.startsWith('@') ? value : `@${value}`;
    setTags((current) => (current.includes(tag) ? current : [...current, tag]));
    setTagInput('');
  };

  const toggleBrowser = (browser: TestCaseBrowser, checked: boolean) =>
    setSettings((current) => ({
      ...current,
      browsers: checked
        ? [...new Set([...current.browsers, browser])]
        : current.browsers.filter((item) => item !== browser),
    }));

  const generateDraft = async () => {
    setAiError(null);
    if (aiPrompt.trim().length < 10) {
      setAiError('Tulis permintaan minimal 10 karakter.');
      return;
    }
    try {
      const draft = await createDraft.mutateAsync({ prompt: aiPrompt.trim(), type: 'UI', context: aiContext.trim() || undefined });
      if (!title.trim()) setTitle(draft.name);
      if (!description.trim()) setDescription(draft.description);
      setPriority(draft.priority);
      if (draft.steps.length > 0) {
        setSteps(draft.steps.map((step, index) => ({
          id: index + 1,
          action: step.action,
          target: step.target,
          value: step.value,
          expected: step.expected,
          enabled: step.enabled,
        })));
        setActiveStepId(draft.steps.length);
      }
      if (draft.code) {
        setCodePath(draft.code.entry);
        setCodeFiles(draft.code.files);
        const entryFile = draft.code.files.find((file) => file.path === draft.code?.entry) ?? draft.code.files[0];
        if (entryFile) setCodeContent(entryFile.content);
        setEditorMode('code');
      }
    } catch (error) {
      setAiError(error instanceof Error ? error.message : 'Gagal membuat draft AI.');
    }
  };

  const save = async (nextStatus: TestCaseStatus = status) => {
    setSaveError(null);
    if (!title.trim()) {
      setSaveError('Judul test case wajib diisi.');
      return;
    }
    const input: CreateTestCaseInput = {
      name: title.trim(),
      description,
      type: 'UI',
      suiteId: suiteId || null,
      priority,
      status: nextStatus,
      tags,
      owner,
      jiraKey,
      steps: steps.map((step) => ({ id: String(step.id), action: step.action, target: step.target, value: step.value, expected: step.expected, enabled: step.enabled })),
      code: codeContent.trim()
        ? {
            entry: codePath.trim(),
            files: [
              { path: codePath.trim(), content: codeContent },
              ...codeFiles.filter((file) => file.path !== codePath.trim()),
            ],
          }
        : { entry: '', files: [] },
      settings,
    };
    try {
      if (editId) {
        await updateTestCase.mutateAsync({ id: editId, input });
      } else {
        await createTestCase.mutateAsync(input);
      }
      navigate('/test-cases');
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Gagal menyimpan test case.');
    }
  };

  const generatedCode = `test('${title.replace(/'/g, "\\'")}', async ({ page }) => {\n${steps
    .filter((s) => s.enabled)
    .map((s) => {
      if (s.action === 'Navigate') return `  await page.goto('${s.target}');`;
      if (s.action === 'Type') return `  await page.locator('${s.target}').fill('${s.value}');`;
      if (s.action === 'Select') return `  await page.locator('${s.target}').selectOption('${s.value}');`;
      if (s.action === 'Hover') return `  await page.locator('${s.target}').hover();`;
      if (s.action === 'Assert Text') return `  await expect(page.locator('${s.target}')).toHaveText('${s.value}');`;
      if (s.action === 'Assert Visible') return `  await expect(page.locator('${s.target}')).toBeVisible();`;
      if (s.action === 'Assert URL') return `  await expect(page).toHaveURL(/${s.expected || s.value || s.target}/);`;
      if (s.action === 'Assert Count') return `  await expect(page.locator('${s.target}')).toHaveCount(${Number(s.value || s.expected) || 0});`;
      if (s.action === 'Wait') return `  await page.locator('${s.target}').waitFor();`;
      if (s.action === 'Screenshot') return `  await page.screenshot({ path: '${s.target || 'screenshot.png'}' });`;
      if (s.action === 'Custom Script') return `  // ${s.target}`;
      return `  await page.locator('${s.target}').click();`;
    })
    .join('\n')}\n});`;

  return (
    <div className="-m-4 flex h-[calc(100vh-4.75rem)] flex-col overflow-hidden sm:-m-5">
      {/* Header Card */}
      <section aria-label="Test case metadata" className="flex shrink-0 flex-col gap-2 border-b border-border bg-card px-5 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            aria-label="Test case title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter test case title..."
            className="-ml-2 min-w-[260px] flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 text-lg font-semibold tracking-tight outline-none transition-colors hover:border-border focus:border-primary focus:bg-background"
          />
          <span
            title="Test type is locked after creation"
            className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-primary/10 px-2.5 text-xs font-medium text-primary"
          >
            <Globe className="size-3.5" />
            <span>UI</span>
            <Lock className="size-3 opacity-75" />
          </span>
        </div>

        <input
          aria-label="Test case description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add description..."
          className="-ml-2 -mt-1 w-full rounded-md border border-transparent bg-transparent px-2 py-1 text-xs text-muted-foreground outline-none transition-colors hover:border-border focus:border-primary focus:bg-background focus:text-foreground"
        />

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5">
            <span className="text-muted-foreground">Suite:</span>
            <select aria-label="Suite" value={suiteId} onChange={(e) => setSuiteId(e.target.value)} className="cursor-pointer bg-transparent font-medium outline-none">
              <option value="">Unassigned</option>
              {suites.map((suite) => <option key={suite.id} value={suite.id}>{suite.name}</option>)}
            </select>
          </label>

          <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5">
            <span className="size-2 rounded-full bg-warning" aria-hidden="true" />
            <select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as TestCasePriority)} className="cursor-pointer bg-transparent font-medium outline-none">
              {(['Low', 'Medium', 'High', 'Critical'] as const).map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>

          <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5">
            <span className="text-muted-foreground">Status:</span>
            <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as TestCaseStatus)} className="cursor-pointer bg-transparent font-medium outline-none">
              {(['Draft', 'Ready', 'Deprecated'] as const).map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>

          <div className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2">
            {tags.map((tag) => (
              <span key={tag} className="inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                {tag}
                <button type="button" aria-label={`Hapus tag ${tag}`} onClick={() => setTags((current) => current.filter((item) => item !== tag))} className="hover:text-destructive"><X className="size-3" /></button>
              </span>
            ))}
            <input
              aria-label="Tambah tag"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
              onBlur={addTag}
              placeholder="+ Tag"
              className="w-14 bg-transparent text-[11px] outline-none"
            />
          </div>

          <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5">
            <span className="grid size-4 place-items-center rounded-full bg-primary text-[9px] font-medium text-primary-foreground">{owner ? owner.split(' ').map((part) => part[0]).join('').slice(0, 2) : '?'}</span>
            <select aria-label="Owner" value={owner} onChange={(e) => setOwner(e.target.value)} className="cursor-pointer bg-transparent font-medium outline-none">
              <option value="">Unassigned</option>
              {caseOwners.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>

          <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5">
            <Link2 className="size-3.5 text-primary" aria-hidden="true" />
            <input aria-label="Jira issue key" value={jiraKey} onChange={(e) => setJiraKey(e.target.value)} className="w-14 bg-transparent font-mono text-[11px] outline-none" />
          </label>
        </div>
      </section>

      {/* 2-Column Split: Center Editor + Aside Browser */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Center Panel */}
        <section className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div role="tablist" aria-label="Test case editor sections" className="flex h-10 shrink-0 items-center gap-5 border-b border-border bg-card px-5">
            {(['steps', 'settings', 'data', 'preconditions'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={centerTab === tab}
                onClick={() => setCenterTab(tab)}
                className={`flex h-full items-center border-b-2 text-xs font-medium capitalize transition-colors ${
                  centerTab === tab ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {centerTab === 'steps' && (
            <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button type="button" size="sm" variant="outline" className="h-7 border-destructive/30 bg-destructive/10 px-2.5 text-[11px] text-destructive hover:bg-destructive/15" disabled>
                    <CircleDot className="size-3.5" />
                    Record
                  </Button>
                  <Button type="button" size="sm" className="h-7 px-2.5 text-[11px]" onClick={addStep}>
                    <Plus className="size-3.5" />
                    Add Step
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="h-7 px-2.5 text-[11px]" disabled>
                    <Library className="size-3.5" />
                    Add from Library
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="h-7 border-primary/40 bg-primary/5 px-2.5 text-[11px] text-primary hover:bg-primary/10" disabled>
                    <Crosshair className="size-3.5" />
                    Pick element
                  </Button>
                </div>

                <div role="group" aria-label="Step editor mode" className="inline-flex rounded border border-border bg-muted p-0.5">
                  <button
                    type="button"
                    aria-pressed={editorMode === 'visual'}
                    onClick={() => setEditorMode('visual')}
                    className={`rounded-sm px-2 py-0.5 text-[11px] font-medium ${editorMode === 'visual' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}
                  >
                    Visual
                  </button>
                  <button
                    type="button"
                    aria-pressed={editorMode === 'code'}
                    onClick={() => setEditorMode('code')}
                    className={`rounded-sm px-2 py-0.5 text-[11px] font-medium ${editorMode === 'code' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}
                  >
                    Code
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2 rounded border border-primary/30 bg-primary/5 p-2.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary">
                  <Sparkles className="size-3.5" />
                  AI draft
                </span>
                <textarea
                  aria-label="Permintaan draft AI"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Deskripsikan test case yang ingin dibuat..."
                  className="min-h-16 w-full resize-y rounded border border-border bg-card px-2 py-1.5 text-xs outline-none focus:border-primary"
                />
                <textarea
                  aria-label="Konteks halaman untuk AI"
                  value={aiContext}
                  onChange={(e) => setAiContext(e.target.value)}
                  placeholder="Opsional: tempel HTML/DOM atau daftar selector halaman target..."
                  className="min-h-12 w-full resize-y rounded border border-border bg-muted/40 px-2 py-1.5 font-mono text-[11px] outline-none focus:border-primary"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">Draft tidak disimpan otomatis; review dulu sebelum save.</span>
                  <Button type="button" size="sm" className="h-7 px-2.5 text-[11px]" onClick={() => void generateDraft()} disabled={createDraft.isPending}>
                    <Sparkles className="size-3.5" />
                    {createDraft.isPending ? 'Generating…' : 'Generate'}
                  </Button>
                </div>
                {aiError && <p role="alert" className="text-[11px] text-destructive">{aiError}</p>}
              </div>

              {editorMode === 'visual' ? (
                <div className="flex flex-col gap-2">
                  {steps.map((step, idx) => {
                    const active = step.id === activeStepId;
                    return (
                      <div
                        key={step.id}
                        onClick={() => setActiveStepId(step.id)}
                        className={`flex flex-col gap-2 rounded border p-2.5 transition-colors ${
                          active ? 'border-primary bg-primary/5' : 'border-border bg-card'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <GripVertical className="size-4 cursor-grab text-muted-foreground" aria-hidden="true" />
                            <span className={`grid size-5 shrink-0 place-items-center rounded-full font-mono text-[11px] ${active ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                              {idx + 1}
                            </span>
                            <select
                              aria-label={`Step ${idx + 1} action`}
                              value={step.action}
                              onChange={(e) => updateStep(step.id, { action: e.target.value })}
                              className="rounded border border-border bg-muted/40 px-2 py-1 text-[11px] font-medium outline-none"
                            >
                              {actions.map((act) => <option key={act} value={act}>{act}</option>)}
                            </select>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              aria-label={`Enable step ${idx + 1}`}
                              checked={step.enabled}
                              onChange={(e) => updateStep(step.id, { enabled: e.target.checked })}
                              className="size-3.5 accent-primary"
                            />
                            <button type="button" aria-label={`Run step ${idx + 1}`} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-primary" disabled>
                              <Play className="size-3.5" />
                            </button>
                            <button type="button" aria-label={`Hapus step ${idx + 1}`} onClick={() => setSteps((current) => current.filter((item) => item.id !== step.id))} className="rounded p-1 text-muted-foreground hover:bg-muted">
                              <X className="size-3.5" />
                            </button>
                            <button type="button" aria-label={`Step ${idx + 1} menu`} className="rounded p-1 text-muted-foreground hover:bg-muted" disabled>
                              <MoreVertical className="size-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className={`grid grid-cols-1 gap-2 pl-6 ${step.action === 'Navigate' ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
                          <div className="flex items-center rounded border border-border bg-muted/40 pr-1">
                            <input
                              type="text"
                              aria-label={`Step ${idx + 1} target`}
                              value={step.target}
                              onChange={(e) => updateStep(step.id, { target: e.target.value })}
                              placeholder={step.action === 'Navigate' ? 'https://...' : 'Selector...'}
                              className="w-full bg-transparent px-2 py-1 font-mono text-[11px] outline-none"
                            />
                            {step.action !== 'Navigate' && (
                              <button type="button" aria-label={`Pick element for step ${idx + 1}`} className="rounded p-0.5 text-primary hover:bg-primary/10" disabled>
                                <Crosshair className="size-3.5" />
                              </button>
                            )}
                          </div>
                          {step.action !== 'Navigate' && (
                            <input
                              type="text"
                              aria-label={`Step ${idx + 1} value`}
                              value={step.value}
                              onChange={(e) => updateStep(step.id, { value: e.target.value })}
                              placeholder="No value"
                              className="rounded border border-border bg-muted/40 px-2 py-1 font-mono text-[11px] outline-none"
                            />
                          )}
                          <input
                            type="text"
                            aria-label={`Step ${idx + 1} expected result`}
                            value={step.expected}
                            onChange={(e) => updateStep(step.id, { expected: e.target.value })}
                            placeholder="Expected result"
                            className="rounded border border-border bg-muted/40 px-2 py-1 text-xs text-muted-foreground outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-muted-foreground">Entry file</span>
                    <input
                      aria-label="Entry file"
                      value={codePath}
                      onChange={(e) => setCodePath(e.target.value)}
                      className="w-full rounded border border-border bg-card px-2 py-1 font-mono text-[11px] outline-none focus:border-primary"
                    />
                  </label>
                  <textarea
                    aria-label="Kode Playwright"
                    value={codeContent}
                    onChange={(e) => setCodeContent(e.target.value)}
                    placeholder={generatedCode}
                    spellCheck={false}
                    className="min-h-[320px] w-full resize-y rounded border border-border bg-card p-3 font-mono text-[11px] leading-relaxed outline-none focus:border-primary"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Entry harus mengekspor default function atau run() yang menerima {'{ page, context, request, env }'}. Kode dijalankan di sandbox worker.
                  </p>
                </div>
              )}
            </div>
          )}

          {centerTab === 'settings' && (
            <div className="p-4">
              <div className="grid grid-cols-1 gap-4 rounded border border-border bg-card p-4 sm:grid-cols-2">
                <div>
                  <span className="mb-1.5 block text-xs font-medium">Browsers</span>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {(['Chromium', 'Firefox', 'WebKit'] as const).map((browser) => (
                      <label key={browser} className="inline-flex items-center gap-1.5">
                        <input type="checkbox" checked={settings.browsers.includes(browser)} onChange={(e) => toggleBrowser(browser, e.target.checked)} className="accent-primary" />
                        {browser}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="case-viewport" className="mb-1 block text-xs font-medium">Viewport</label>
                  <select id="case-viewport" value={settings.viewport} onChange={(e) => setSettings((current) => ({ ...current, viewport: e.target.value }))} className="w-full rounded border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px]">
                    <option>1440 x 900 (Desktop)</option>
                    <option>768 x 1024 (Tablet)</option>
                    <option>390 x 844 (Mobile)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="case-timeout" className="mb-1 block text-xs font-medium">Timeout (ms)</label>
                  <input id="case-timeout" type="number" value={settings.timeoutMs} onChange={(e) => setSettings((current) => ({ ...current, timeoutMs: Number(e.target.value) || 0 }))} className="w-full rounded border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px]" />
                </div>
                <div>
                  <label htmlFor="case-retries" className="mb-1 block text-xs font-medium">Retries</label>
                  <input id="case-retries" type="number" value={settings.retries} onChange={(e) => setSettings((current) => ({ ...current, retries: Number(e.target.value) || 0 }))} className="w-full rounded border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px]" />
                </div>
                <label className="flex cursor-pointer items-center justify-between border-t border-border pt-3 sm:col-span-2">
                  <span className="text-xs font-medium">Continue on failure</span>
                  <input type="checkbox" checked={settings.continueOnFailure} onChange={(e) => setSettings((current) => ({ ...current, continueOnFailure: e.target.checked }))} className="accent-primary" />
                </label>
              </div>
            </div>
          )}

          {centerTab === 'data' && (
            <div className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Data-Driven Parameters</span>
                <Button type="button" size="sm" variant="outline" className="h-7 px-2.5 text-[11px]" disabled>
                  <Upload className="size-3.5" />
                  Import CSV
                </Button>
              </div>
              <div className="overflow-hidden rounded border border-border bg-card">
                <table className="w-full border-collapse text-left font-mono text-[11px]">
                  <thead className="border-b border-border bg-muted/40">
                    <tr><th className="px-3 py-2">promoCode</th><th className="px-3 py-2">expectedTotal</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    <tr><td className="px-3 py-2">SAVE20</td><td className="px-3 py-2">$79.20</td></tr>
                    <tr><td className="px-3 py-2">WELCOME10</td><td className="px-3 py-2">$89.10</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {centerTab === 'preconditions' && (
            <div className="p-4">
              <div className="divide-y divide-border rounded border border-border bg-card text-xs">
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span>TC-1001 · Seed authenticated shopper session</span>
                  <span className="font-mono text-[11px] text-primary">Test Case</span>
                </div>
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span>beforeEach · Reset cart &amp; add SKU-442</span>
                  <span className="font-mono text-[11px] text-muted-foreground">Hook</span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right Panel: Aside Browser (for UI Test) */}
        {/* Right Panel: step preview */}
        <aside aria-label="Step preview" className="flex w-full shrink-0 flex-col border-t border-border bg-muted/30 lg:w-[45%] lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/60 px-2 pt-1.5">
            <div className="flex items-center gap-1.5 rounded-t border border-b-0 border-border bg-card px-2.5 py-1 text-[11px] font-medium">
              <Lock className="size-3 text-primary" />
              <span>Preview</span>
            </div>
            <div className="flex items-center gap-1 pb-1">
              {([
                { id: 'desktop', Icon: Monitor, label: 'Desktop viewport' },
                { id: 'tablet', Icon: Tablet, label: 'Tablet viewport' },
                { id: 'mobile', Icon: Smartphone, label: 'Mobile viewport' },
              ] as const).map(({ id, Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-label={label}
                  onClick={() => setViewport(id)}
                  className={`rounded p-1 ${viewport === id ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}
                >
                  <Icon className="size-3.5" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1 border-b border-border bg-card px-2 py-1.5">
            <div className="flex-1 truncate rounded border border-border bg-muted/40 px-2 py-1 font-mono text-[11px]">
              {steps.find((step) => step.action === 'Navigate' && step.target)?.target ?? 'about:blank'}
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-3 overflow-y-auto bg-card p-4">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-sm font-semibold">Langkah</span>
              <span className="font-mono text-[11px] text-muted-foreground">{steps.filter((step) => step.enabled).length} aktif / {steps.length}</span>
            </div>
            {steps.length === 0 ? (
              <p className="text-xs text-muted-foreground">Belum ada langkah. Tambahkan step di editor.</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {steps.map((step, index) => (
                  <li key={step.id} className={`rounded border p-2 text-xs ${step.enabled ? 'border-border' : 'border-dashed opacity-50'}`}>
                    <div className="flex items-center gap-2">
                      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-muted font-mono text-[10px]">{index + 1}</span>
                      <span className="font-medium">{step.action}</span>
                      <code className="truncate text-[11px] text-muted-foreground">{step.target || '—'}</code>
                    </div>
                    {step.value && <p className="mt-1 pl-7 font-mono text-[11px]">value: {step.value}</p>}
                    {step.expected && <p className="mt-0.5 pl-7 text-[11px] text-muted-foreground">expected: {step.expected}</p>}
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="flex flex-col gap-1 border-t border-border bg-muted/30 p-3 font-mono text-[11px] text-muted-foreground">
            <span>Viewport: {viewport}</span>
            <span>Browser preview & selector picker belum tersedia.</span>
          </div>
        </aside>
      </div>

      {/* Sticky Bottom Bar */}
      <footer className="flex h-12 shrink-0 items-center justify-between gap-3 border-t border-border bg-card px-5">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {saveError ? <span role="alert" className="text-destructive">{saveError}</span> : <><span className="size-2 rounded-full bg-success" aria-hidden="true" /><span>{editId ? 'Editing existing test case' : 'Not saved yet'}</span></>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => navigate('/test-cases')} disabled={saving}>Cancel</Button>
          <Button type="button" variant="outline" size="sm" onClick={() => void save('Draft')} disabled={saving}>Save Draft</Button>
          <Button type="button" variant="outline" size="sm" className="border-primary/40 bg-primary/5 text-primary hover:bg-primary/10" onClick={() => void save('Ready')} disabled={saving}>
            <Play className="size-3.5" />
            Save &amp; Run
          </Button>
          <Button type="button" size="sm" onClick={() => void save()} disabled={saving}>{saving ? 'Menyimpan…' : 'Save'}</Button>
        </div>
      </footer>
    </div>
  );
}
