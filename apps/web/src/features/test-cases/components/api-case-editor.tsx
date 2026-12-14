import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2, ChevronDown, GripVertical, Library, Link2, Lock, Play, Plug, Plus, Sparkles, Upload, X,
} from 'lucide-react';
import type {
  CreateTestCaseInput,
  TestCasePriority,
  TestCaseStatus,
} from '@qa/shared';
import { Button } from '@/components/ui/button';
import { useEnvironments } from '@/features/environments/environments-api';
import { useTestSuites } from '@/features/test-suites/test-suites-api';
import { caseOwners } from '../test-cases-data';
import { useCreateTestCase, useTestCase, useUpdateTestCase } from '../test-cases-api';
import { useCreateTestCaseDraft } from '../ai-draft-api';

type Expectation = { id: number; text: string; actual: string };
type Extraction = { id: number; path: string; variable: string };
type BodyType = 'json' | 'multipart' | 'none';
type FormField = { id: number; key: string; kind: 'text' | 'file'; value: string; fileName?: string };
type KeyValueRow = { id: number; key: string; value: string; enabled: boolean };

type ApiStep = {
  id: number;
  name: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  bodyType: BodyType;
  body: string;
  formFields: FormField[];
  statusText: string;
  expectations: Expectation[];
  extractions: Extraction[];
};

const methodBadgeClass: Record<ApiStep['method'], string> = {
  GET: 'bg-primary/10 text-primary',
  POST: 'bg-success/15 text-success',
  PUT: 'bg-warning/15 text-warning',
  PATCH: 'bg-warning/15 text-warning',
  DELETE: 'bg-destructive/15 text-destructive',
};

export function ApiCaseEditor({ editId }: { editId?: string }) {
  const navigate = useNavigate();
  const { data: suites = [] } = useTestSuites();
  const { data: environments = [] } = useEnvironments();
  const { data: existing } = useTestCase(editId);
  const createTestCase = useCreateTestCase();
  const updateTestCase = useUpdateTestCase();
  const createDraft = useCreateTestCaseDraft();
  const saving = createTestCase.isPending || updateTestCase.isPending;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [suiteId, setSuiteId] = useState('');
  const [environmentId, setEnvironmentId] = useState('');
  const [priority, setPriority] = useState<TestCasePriority>('Medium');
  const [status, setStatus] = useState<TestCaseStatus>('Draft');
  const [owner, setOwner] = useState('');
  const [jiraKey, setJiraKey] = useState('');
  const [tags] = useState<string[]>([]);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [centerTab, setCenterTab] = useState<'steps' | 'data' | 'settings' | 'preconditions'>('steps');
  const [steps, setSteps] = useState<ApiStep[]>([]);
  const [addingExpectStepId, setAddingExpectStepId] = useState<number | null>(null);
  const [expSubject, setExpSubject] = useState<'Status code' | 'JSON' | 'Response time' | 'Header'>('JSON');
  const [expPath, setExpPath] = useState('$.data.id');
  const [expOp, setExpOp] = useState<'equals' | 'exists' | 'contains' | 'is less than'>('equals');
  const [expValue, setExpValue] = useState('');
  const [addingExtractStepId, setAddingExtractStepId] = useState<number | null>(null);
  const [extractPath, setExtractPath] = useState('$.data.');
  const [extractVar, setExtractVar] = useState('');
  const [reqTabByStep, setReqTabByStep] = useState<Record<number, 'params' | 'headers' | 'body'>>({ 1: 'body' });
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiContext, setAiContext] = useState('');
  const [aiError, setAiError] = useState<string | null>(null);

  const generateDraft = async () => {
    setAiError(null);
    if (aiPrompt.trim().length < 10) {
      setAiError('Tulis permintaan minimal 10 karakter.');
      return;
    }
    try {
      const draft = await createDraft.mutateAsync({ prompt: aiPrompt.trim(), type: 'API', context: aiContext.trim() || undefined });
      if (!title.trim()) setTitle(draft.name);
      if (!description.trim()) setDescription(draft.description);
      setPriority(draft.priority);
      if (draft.apiSteps.length > 0) {
        setSteps(draft.apiSteps.map((step, index) => ({
          id: index + 1,
          name: step.name,
          method: step.method,
          url: step.url,
          params: step.params.map((row, rowIndex) => ({ id: rowIndex + 1, key: row.key, value: row.value, enabled: row.enabled })),
          headers: step.headers.map((row, rowIndex) => ({ id: rowIndex + 1, key: row.key, value: row.value, enabled: row.enabled })),
          bodyType: step.bodyType,
          body: step.body,
          formFields: step.formFields.map((field, fieldIndex) => ({ id: fieldIndex + 1, key: field.key, kind: field.kind, value: field.value, fileName: field.fileName })),
          statusText: '',
          expectations: step.expectations.map((expectation, expectationIndex) => ({ id: expectationIndex + 1, text: expectation.text, actual: expectation.actual })),
          extractions: step.extractions.map((extraction, extractionIndex) => ({ id: extractionIndex + 1, path: extraction.path, variable: extraction.variable })),
        })));
      }
    } catch (error) {
      setAiError(error instanceof Error ? error.message : 'Gagal membuat draft AI.');
    }
  };

  const updateStep = (id: number, patch: Partial<ApiStep>) =>
    setSteps((current) => current.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const addKvRow = (step: ApiStep, field: 'params' | 'headers') => {
    const list = step[field];
    const nextId = (list.at(-1)?.id ?? 0) + 1;
    updateStep(step.id, { [field]: [...list, { id: nextId, key: '', value: '', enabled: true }] });
  };

  const updateKvRow = (step: ApiStep, field: 'params' | 'headers', rowId: number, patch: Partial<KeyValueRow>) =>
    updateStep(step.id, {
      [field]: step[field].map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
    });

  const removeKvRow = (step: ApiStep, field: 'params' | 'headers', rowId: number) =>
    updateStep(step.id, { [field]: step[field].filter((r) => r.id !== rowId) });

  const openAddExpectation = (stepId: number) => {
    setAddingExpectStepId(stepId);
    setExpSubject('JSON');
    setExpPath('$.data.');
    setExpOp('equals');
    setExpValue('');
  };

  const commitExpectation = (step: ApiStep) => {
    const needsPath = expSubject === 'JSON' || expSubject === 'Header';
    const needsValue = expOp !== 'exists';
    if (needsPath && !expPath.trim()) return;
    if (needsValue && !expValue.trim()) return;
    const parts = [expSubject, needsPath ? expPath.trim() : '', expOp, needsValue ? expValue.trim() : ''].filter(Boolean);
    const nextId = (step.expectations.at(-1)?.id ?? 0) + 1;
    updateStep(step.id, {
      expectations: [...step.expectations, { id: nextId, text: parts.join(' '), actual: 'Pending' }],
    });
    setAddingExpectStepId(null);
  };

  const removeExpectation = (step: ApiStep, expId: number) =>
    updateStep(step.id, { expectations: step.expectations.filter((e) => e.id !== expId) });

  const openAddExtraction = (stepId: number) => {
    setAddingExtractStepId(stepId);
    setExtractPath('$.data.');
    setExtractVar('');
  };

  const commitExtraction = (step: ApiStep) => {
    const path = extractPath.trim();
    const variable = extractVar.trim().replace(/^\{\{|\}\}$/g, '');
    if (!path || !variable) return;
    const nextId = (step.extractions.at(-1)?.id ?? 0) + 1;
    updateStep(step.id, { extractions: [...step.extractions, { id: nextId, path, variable }] });
    setAddingExtractStepId(null);
  };

  const removeExtraction = (step: ApiStep, extId: number) =>
    updateStep(step.id, { extractions: step.extractions.filter((e) => e.id !== extId) });

  const addFormField = (step: ApiStep) => {
    const nextId = (step.formFields.at(-1)?.id ?? 0) + 1;
    updateStep(step.id, {
      formFields: [...step.formFields, { id: nextId, key: '', kind: 'file', value: '', fileName: '' }],
    });
  };

  const updateFormField = (step: ApiStep, fieldId: number, patch: Partial<FormField>) =>
    updateStep(step.id, {
      formFields: step.formFields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)),
    });

  const removeFormField = (step: ApiStep, fieldId: number) =>
    updateStep(step.id, { formFields: step.formFields.filter((f) => f.id !== fieldId) });

  const addStep = () => {
    const nextId = (steps.at(-1)?.id ?? 0) + 1;
    setSteps((current) => [
      ...current,
      {
        id: nextId,
        name: `API Step ${nextId}`,
        method: 'GET',
        url: '{{baseUrl}}/v2/endpoint',
        params: [],
        headers: [{ id: 1, key: 'Authorization', value: 'Bearer {{apiAdminKey}}', enabled: true }],
        bodyType: 'none',
        body: '',
        formFields: [],
        statusText: 'Pending',
        expectations: [{ id: 1, text: 'Status code equals 200', actual: '—' }],
        extractions: [],
      },
    ]);
  };

  const allExtractions = steps.flatMap((s) => s.extractions);
  const allExpectations = steps.flatMap((s) => s.expectations);
  const environment = environments.find((item) => item.id === environmentId) ?? environments[0];
  const resolveUrl = (url: string) => url.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (match, key: string) => {
    const variable = environment?.variables.find((item) => item.key.toLowerCase() === key.toLowerCase());
    return variable && variable.type !== 'secret' ? variable.value : match;
  });

  useEffect(() => {
    if (!environmentId && environments.length > 0) {
      setEnvironmentId(environments[0].id);
    }
  }, [environmentId, environments]);

  useEffect(() => {
    if (!existing || hydrated) return;
    setTitle(existing.name);
    setDescription(existing.description);
    setSuiteId(existing.suiteId ?? '');
    setPriority(existing.priority);
    setStatus(existing.status);
    setOwner(existing.owner || 'Marcus Chen');
    setJiraKey(existing.jiraKey);
    setSteps(existing.apiSteps.map((step, index) => ({
      id: index + 1,
      name: step.name,
      method: step.method,
      url: step.url,
      params: step.params.map((row, rowIndex) => ({ id: rowIndex + 1, ...row })),
      headers: step.headers.map((row, rowIndex) => ({ id: rowIndex + 1, ...row })),
      bodyType: step.bodyType,
      body: step.body,
      formFields: step.formFields.map((field, fieldIndex) => ({ id: fieldIndex + 1, key: field.key, kind: field.kind, value: field.value, fileName: field.fileName })),
      statusText: 'Pending',
      expectations: step.expectations.map((expectation, expectationIndex) => ({ id: expectationIndex + 1, text: expectation.text, actual: expectation.actual })),
      extractions: step.extractions.map((extraction, extractionIndex) => ({ id: extractionIndex + 1, path: extraction.path, variable: extraction.variable })),
    })));
    setHydrated(true);
  }, [existing, hydrated]);

  const save = async (nextStatus: TestCaseStatus = status) => {
    setSaveError(null);
    if (!title.trim()) {
      setSaveError('Judul test case wajib diisi.');
      return;
    }
    const input: CreateTestCaseInput = {
      name: title.trim(),
      description,
      type: 'API',
      suiteId: suiteId || null,
      priority,
      status: nextStatus,
      tags,
      owner,
      jiraKey,
      apiSteps: steps.map((step) => ({
        id: String(step.id),
        name: step.name,
        method: step.method,
        url: step.url,
        params: step.params.map(({ key, value, enabled }) => ({ key, value, enabled })),
        headers: step.headers.map(({ key, value, enabled }) => ({ key, value, enabled })),
        bodyType: step.bodyType,
        body: step.body,
        formFields: step.formFields.map((field) => ({
          id: String(field.id),
          key: field.key,
          kind: field.kind,
          value: field.value,
          ...(field.fileName ? { fileName: field.fileName } : {}),
        })),
        expectations: step.expectations.map((expectation) => ({ id: String(expectation.id), text: expectation.text, actual: expectation.actual })),
        extractions: step.extractions.map((extraction) => ({ id: String(extraction.id), path: extraction.path, variable: extraction.variable })),
      })),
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

  return (
    <div className="-m-4 flex h-[calc(100vh-4.75rem)] flex-col overflow-hidden sm:-m-5">
      {/* Header Card */}
      <section aria-label="Test case metadata" className="flex shrink-0 flex-col gap-2 border-b border-border bg-card px-5 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            aria-label="Test case title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter API test case title..."
            className="-ml-2 min-w-[260px] flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 text-lg font-semibold tracking-tight outline-none transition-colors hover:border-border focus:border-success focus:bg-background"
          />
          <span
            title="Test type is locked after creation"
            className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-success/15 px-2.5 text-xs font-medium text-success"
          >
            <Plug className="size-3.5" />
            <span>API</span>
            <Lock className="size-3 opacity-75" />
          </span>
        </div>

        <input
          aria-label="Test case description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add description..."
          className="-ml-2 -mt-1 w-full rounded-md border border-transparent bg-transparent px-2 py-1 text-xs text-muted-foreground outline-none transition-colors hover:border-border focus:border-success focus:bg-background focus:text-foreground"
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
              {['Low', 'Medium', 'High', 'Critical'].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>

          <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5">
            <span className="text-muted-foreground">Status:</span>
            <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as TestCaseStatus)} className="cursor-pointer bg-transparent font-medium outline-none">
              <option value="Draft">Draft</option>
              <option value="Ready">Ready</option>
              <option value="Deprecated">Deprecated</option>
            </select>
          </label>

          <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5">
            <span className={environment ? 'size-2 rounded-full bg-success' : 'size-2 rounded-full bg-muted-foreground'} aria-hidden="true" />
            <span className="text-muted-foreground">Env:</span>
            <select aria-label="Environment" value={environment?.id ?? ''} onChange={(e) => setEnvironmentId(e.target.value)} className="max-w-36 cursor-pointer bg-transparent font-medium outline-none">
              {environments.length === 0 && <option value="">Belum ada environment</option>}
              {environments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>

          <div className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2">
            {tags.map((tag, index) => <span key={tag} className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${index === 0 ? 'bg-success/15 text-success' : 'bg-muted text-muted-foreground'}`}>{tag}</span>)}
          </div>

          <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5">
            <span className="grid size-4 place-items-center rounded-full bg-secondary text-[9px] font-medium text-secondary-foreground">{owner ? owner.split(' ').map((part) => part[0]).join('').slice(0, 2) : '?'}</span>
            <select aria-label="Owner" value={owner} onChange={(e) => setOwner(e.target.value)} className="cursor-pointer bg-transparent font-medium outline-none">
              <option value="">Unassigned</option>
              {caseOwners.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>

          <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5">
            <Link2 className="size-3.5 text-success" aria-hidden="true" />
            <input aria-label="Jira issue key" value={jiraKey} onChange={(e) => setJiraKey(e.target.value)} className="w-14 bg-transparent font-mono text-[11px] outline-none" />
          </label>
        </div>
      </section>

      {/* 2-Column Split */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Center Panel */}
        <section className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div role="tablist" aria-label="API test builder sections" className="flex h-10 shrink-0 items-center justify-between gap-4 border-b border-border bg-card px-5">
            <div className="flex h-full items-center gap-5">
              {([
                { id: 'steps', label: `Steps (${steps.length})` },
                { id: 'data', label: 'Data' },
                { id: 'settings', label: 'Settings' },
                { id: 'preconditions', label: 'Preconditions' },
              ] as const).map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={centerTab === id}
                  onClick={() => setCenterTab(id)}
                  className={`flex h-full items-center border-b-2 text-xs font-medium transition-colors ${
                    centerTab === id ? 'border-success text-success' : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button type="button" className="inline-flex h-7 items-center gap-1 rounded-md bg-success/15 px-2.5 text-xs font-medium text-success transition-colors hover:bg-success/20">
              <Play className="size-3.5" />
              <span>Run All Steps</span>
            </button>
          </div>

          {centerTab === 'steps' && (
            <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
              <div className="flex flex-col gap-2 rounded border border-success/30 bg-success/5 p-2.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-success">
                  <Sparkles className="size-3.5" />
                  AI draft
                </span>
                <textarea
                  aria-label="Permintaan draft AI"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Deskripsikan test case API yang ingin dibuat..."
                  className="min-h-16 w-full resize-y rounded border border-border bg-card px-2 py-1.5 text-xs outline-none focus:border-success"
                />
                <textarea
                  aria-label="Konteks halaman untuk AI"
                  value={aiContext}
                  onChange={(e) => setAiContext(e.target.value)}
                  placeholder="Opsional: tempel HTML/DOM, contoh response, atau daftar field..."
                  className="min-h-12 w-full resize-y rounded border border-border bg-muted/40 px-2 py-1.5 font-mono text-[11px] outline-none focus:border-success"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">Draft tidak disimpan otomatis; review dulu sebelum save.</span>
                  <Button type="button" size="sm" className="h-7 bg-success px-2.5 text-[11px] text-white hover:bg-success/90" onClick={() => void generateDraft()} disabled={createDraft.isPending}>
                    <Sparkles className="size-3.5" />
                    {createDraft.isPending ? 'Generating…' : 'Generate'}
                  </Button>
                </div>
                {aiError && <p role="alert" className="text-[11px] text-destructive">{aiError}</p>}
              </div>

              {steps.map((step, idx) => {
                const availableVars = steps.slice(0, idx).flatMap((prev) => prev.extractions);
                const reqTab = reqTabByStep[step.id] ?? 'params';
                return (
                <details
                  key={step.id}
                  open={idx === 0}
                  className={`rounded-lg border bg-card transition-shadow ${idx === 0 ? 'border-success/50 shadow-sm' : 'border-border'}`}
                >
                  <summary className={`flex cursor-pointer select-none items-center justify-between gap-2.5 px-3.5 py-2.5 ${idx === 0 ? 'rounded-t-lg bg-success/5' : 'rounded-lg hover:bg-muted/40'}`}>
                    <div className="flex min-w-0 items-center gap-2">
                      <GripVertical className="size-4 shrink-0 cursor-grab text-muted-foreground/70" aria-hidden="true" />
                      <span className={`grid size-5 shrink-0 place-items-center rounded-full font-mono text-[11px] font-medium ${idx === 0 ? 'bg-success text-white' : 'bg-muted text-foreground'}`}>
                        {idx + 1}
                      </span>
                      <input
                        aria-label={`Step ${idx + 1} name`}
                        value={step.name}
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') e.stopPropagation(); }}
                        onChange={(e) => updateStep(step.id, { name: e.target.value })}
                        placeholder={`Step ${idx + 1}`}
                        className="min-w-[100px] max-w-[180px] truncate rounded border border-transparent bg-transparent px-1.5 py-0.5 text-sm font-semibold outline-none hover:border-border focus:border-success focus:bg-background"
                      />
                      <span className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-medium ${methodBadgeClass[step.method]}`}>
                        {step.method}
                      </span>
                      <span className="truncate font-mono text-xs text-muted-foreground">{step.url}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 font-mono text-[11px] text-success">
                        <CheckCircle2 className="size-3" />
                        <span>{step.statusText}</span>
                      </span>
                      <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
                    </div>
                  </summary>

                  <div className="flex flex-col gap-4 border-t border-border p-4">
                    <div className="flex flex-col gap-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="font-semibold uppercase tracking-wider">Request</span>
                        <label className="flex items-center gap-1.5 font-mono">
                          <span>Content-Type:</span>
                          <select
                            aria-label={`Step ${idx + 1} body type`}
                            value={step.bodyType}
                            onChange={(e) => {
                              const nextType = e.target.value as BodyType;
                              updateStep(step.id, {
                                bodyType: nextType,
                                formFields: nextType === 'multipart' && step.formFields.length === 0
                                  ? [{ id: 1, key: 'photo', kind: 'file', value: '', fileName: '' }]
                                  : step.formFields,
                              });
                            }}
                            className="h-6 cursor-pointer rounded border border-input bg-background px-1.5 text-[11px] text-foreground outline-none"
                          >
                            <option value="json">application/json</option>
                            <option value="multipart">multipart/form-data</option>
                            <option value="none">none</option>
                          </select>
                        </label>
                      </div>
                      {availableVars.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="text-muted-foreground">From previous steps:</span>
                          {availableVars.map((v) => (
                            <button
                              key={`${v.id}-${v.variable}`}
                              type="button"
                              title={`Insert {{${v.variable}}} into URL`}
                              onClick={() => updateStep(step.id, { url: `${step.url}{{${v.variable}}}` })}
                              className="rounded border border-success/30 bg-success/10 px-1.5 py-0.5 font-mono text-success transition-colors hover:bg-success/20"
                            >
                              + {`{{${v.variable}}}`}
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="flex h-8 overflow-hidden rounded-md border border-input bg-background focus-within:border-success focus-within:ring-1 focus-within:ring-success/30">
                        <select
                          aria-label={`Step ${idx + 1} method`}
                          value={step.method}
                          onChange={(e) => updateStep(step.id, { method: e.target.value as ApiStep['method'] })}
                          className="cursor-pointer border-r border-input bg-muted/40 px-2.5 font-mono text-xs font-medium text-success outline-none"
                        >
                          {(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const).map((m) => <option key={m} value={m}>{m}</option>)}
                        </select>
                        <input
                          aria-label={`Step ${idx + 1} URL`}
                          value={step.url}
                          onChange={(e) => updateStep(step.id, { url: e.target.value })}
                          className="min-w-0 flex-1 bg-transparent px-2.5 font-mono text-xs outline-none"
                        />
                      </div>
                      {step.url.includes('{{') && (
                        <p className="font-mono text-[11px] text-muted-foreground">
                          → {resolveUrl(step.url)} {environment ? `(${environment.name})` : '(environment belum dipilih)'}
                        </p>
                      )}
                      {environment && environment.variables.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-[11px] text-muted-foreground">Variable:</span>
                          {environment.variables.map((variable) => (
                            <button
                              key={variable.id}
                              type="button"
                              onClick={() => updateStep(step.id, { url: `${step.url}{{${variable.key}}}` })}
                              title={variable.type === 'secret' ? 'Secret tidak bisa di-resolve di editor' : variable.value}
                              className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:bg-success/15 hover:text-success"
                            >
                              {`+{{${variable.key}}}`}{variable.type === 'secret' ? ' (secret)' : ''}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Request Sub-tabs: Params / Headers / Body */}
                      <div className="flex items-center justify-between border-b border-border text-[11px]">
                        <div className="flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => setReqTabByStep((cur) => ({ ...cur, [step.id]: 'params' }))}
                            className={`border-b-2 py-1.5 font-medium ${reqTab === 'params' ? 'border-success text-success' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                          >
                            Params ({step.params.filter((p) => p.enabled && p.key).length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setReqTabByStep((cur) => ({ ...cur, [step.id]: 'headers' }))}
                            className={`border-b-2 py-1.5 font-medium ${reqTab === 'headers' ? 'border-success text-success' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                          >
                            Headers ({step.headers.filter((h) => h.enabled && h.key).length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setReqTabByStep((cur) => ({ ...cur, [step.id]: 'body' }))}
                            className={`border-b-2 py-1.5 font-medium ${reqTab === 'body' ? 'border-success text-success' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                          >
                            Body {step.bodyType !== 'none' ? `(${step.bodyType})` : ''}
                          </button>
                        </div>
                        {reqTab === 'headers' && step.bodyType === 'multipart' && (
                          <span className="font-mono text-[10px] text-muted-foreground">Content-Type: multipart/form-data (auto)</span>
                        )}
                      </div>

                      {reqTab === 'params' && (
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-muted-foreground">Query Parameters</span>
                            <button type="button" onClick={() => addKvRow(step, 'params')} className="inline-flex items-center gap-1 font-medium text-success hover:underline">
                              <Plus className="size-3.5" /> Add param
                            </button>
                          </div>
                          {step.params.length === 0 ? (
                            <p className="text-[11px] text-muted-foreground">No query params. Click + Add param to append ?key=value.</p>
                          ) : step.params.map((row) => (
                            <div key={row.id} className="flex items-center gap-1.5 text-[11px]">
                              <input type="checkbox" checked={row.enabled} onChange={(e) => updateKvRow(step, 'params', row.id, { enabled: e.target.checked })} className="size-3.5 accent-success" />
                              <input value={row.key} onChange={(e) => updateKvRow(step, 'params', row.id, { key: e.target.value })} placeholder="key (e.g. page)" className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-2 font-mono outline-none focus:border-success" />
                              <input value={row.value} onChange={(e) => updateKvRow(step, 'params', row.id, { value: e.target.value })} placeholder="value or {{var}}" className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-2 font-mono outline-none focus:border-success" />
                              <button type="button" aria-label="Remove param" onClick={() => removeKvRow(step, 'params', row.id)} className="rounded p-1 text-muted-foreground hover:text-destructive"><X className="size-3.5" /></button>
                            </div>
                          ))}
                        </div>
                      )}

                      {reqTab === 'headers' && (
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-muted-foreground">Custom Request Headers</span>
                            <button type="button" onClick={() => addKvRow(step, 'headers')} className="inline-flex items-center gap-1 font-medium text-success hover:underline">
                              <Plus className="size-3.5" /> Add header
                            </button>
                          </div>
                          {step.headers.length === 0 ? (
                            <p className="text-[11px] text-muted-foreground">No custom headers.</p>
                          ) : step.headers.map((row) => (
                            <div key={row.id} className="flex items-center gap-1.5 text-[11px]">
                              <input type="checkbox" checked={row.enabled} onChange={(e) => updateKvRow(step, 'headers', row.id, { enabled: e.target.checked })} className="size-3.5 accent-success" />
                              <input value={row.key} onChange={(e) => updateKvRow(step, 'headers', row.id, { key: e.target.value })} placeholder="Header (e.g. X-Api-Key)" className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-2 font-mono outline-none focus:border-success" />
                              <input value={row.value} onChange={(e) => updateKvRow(step, 'headers', row.id, { value: e.target.value })} placeholder="Value or {{var}}" className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-2 font-mono outline-none focus:border-success" />
                              <button type="button" aria-label="Remove header" onClick={() => removeKvRow(step, 'headers', row.id)} className="rounded p-1 text-muted-foreground hover:text-destructive"><X className="size-3.5" /></button>
                            </div>
                          ))}
                        </div>
                      )}

                      {reqTab === 'body' && step.bodyType === 'none' && (
                        <p className="text-[11px] text-muted-foreground">This request has no body. Change Content-Type above to send JSON or Multipart Form Data.</p>
                      )}

                      {reqTab === 'body' && step.bodyType === 'json' && (
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">JSON Body</label>
                          <textarea
                            rows={2}
                            value={step.body}
                            onChange={(e) => updateStep(step.id, { body: e.target.value })}
                            placeholder="{}"
                            className="w-full resize-y rounded-md border border-input bg-background px-2.5 py-1.5 font-mono text-xs outline-none focus:border-success focus:ring-1 focus:ring-success/30"
                          />
                        </div>
                      )}

                      {reqTab === 'body' && step.bodyType === 'multipart' && (
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-medium text-muted-foreground">Form Data (multipart/form-data)</span>
                            <button type="button" onClick={() => addFormField(step)} className="inline-flex items-center gap-1 text-success hover:underline">
                              <Plus className="size-3.5" />
                              <span>Add field</span>
                            </button>
                          </div>
                          {step.formFields.map((field) => (
                            <div key={field.id} className="flex flex-wrap items-center gap-1.5 rounded border border-border bg-muted/30 p-1.5 text-[11px]">
                              <input
                                aria-label="Field name"
                                value={field.key}
                                onChange={(e) => updateFormField(step, field.id, { key: e.target.value })}
                                placeholder="field_name (e.g. photo)"
                                className="min-w-[110px] flex-1 rounded border border-border bg-background px-2 py-1 font-mono outline-none"
                              />
                              <select
                                aria-label="Field type"
                                value={field.kind}
                                onChange={(e) => updateFormField(step, field.id, { kind: e.target.value as 'text' | 'file' })}
                                className="rounded border border-border bg-background px-2 py-1 outline-none"
                              >
                                <option value="file">File</option>
                                <option value="text">Text</option>
                              </select>
                              {field.kind === 'file' ? (
                                <label className="flex min-w-[140px] flex-1 cursor-pointer items-center gap-1.5 rounded border border-dashed border-border bg-background px-2 py-1 font-mono hover:border-success">
                                  <Upload className="size-3.5 shrink-0 text-success" />
                                  <span className="truncate text-muted-foreground">{field.fileName || 'Choose photo / file...'}</span>
                                  <input
                                    type="file"
                                    className="sr-only"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) updateFormField(step, field.id, { fileName: `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)` });
                                    }}
                                  />
                                </label>
                              ) : (
                                <input
                                  aria-label="Field value"
                                  value={field.value}
                                  onChange={(e) => updateFormField(step, field.id, { value: e.target.value })}
                                  placeholder="value or {{variable}}"
                                  className="min-w-[140px] flex-1 rounded border border-border bg-background px-2 py-1 font-mono outline-none"
                                />
                              )}
                              <button
                                type="button"
                                aria-label="Remove field"
                                onClick={() => removeFormField(step, field.id)}
                                className="rounded p-1 text-muted-foreground hover:text-destructive"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5 border-t border-border pt-2">
                      <div className="flex items-center justify-between text-[11px] font-medium text-success">
                        <span className="uppercase tracking-wider">Expect</span>
                        <button type="button" onClick={() => openAddExpectation(step.id)} className="inline-flex items-center gap-1 hover:underline">
                          <Plus className="size-3.5" />
                          <span>Add expectation</span>
                        </button>
                      </div>
                      {step.expectations.map((exp) => (
                        <div key={exp.id} className="group flex items-center justify-between gap-2 rounded border border-success/25 bg-success/10 px-2.5 py-1.5 text-xs">
                          <span className="flex items-center gap-2">
                            <CheckCircle2 className="size-4 shrink-0 text-success" />
                            <span>{exp.text}</span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[11px] text-success">{exp.actual}</span>
                            <button
                              type="button"
                              aria-label={`Remove expectation ${exp.text}`}
                              onClick={() => removeExpectation(step, exp.id)}
                              className="rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus:opacity-100"
                            >
                              <X className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}

                      {addingExpectStepId === step.id && (
                        <div
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') setAddingExpectStepId(null);
                            if (e.key === 'Enter') { e.preventDefault(); commitExpectation(step); }
                          }}
                          className="flex flex-wrap items-center gap-1.5 rounded border border-success/40 bg-muted/40 p-2 text-[11px]"
                        >
                          <select
                            aria-label="Expectation subject"
                            value={expSubject}
                            onChange={(e) => {
                              const next = e.target.value as typeof expSubject;
                              setExpSubject(next);
                              if (next === 'Status code') { setExpOp('equals'); setExpValue('200'); }
                              else if (next === 'Response time') { setExpOp('is less than'); setExpValue('500 ms'); }
                              else if (next === 'Header') { setExpPath('Content-Type'); setExpOp('contains'); setExpValue('application/json'); }
                              else { setExpPath('$.data.'); setExpOp('equals'); setExpValue(''); }
                            }}
                            className="rounded border border-border bg-background px-2 py-1 font-medium outline-none"
                          >
                            <option value="Status code">Status code</option>
                            <option value="JSON">JSON</option>
                            <option value="Response time">Response time</option>
                            <option value="Header">Header</option>
                          </select>

                          {(expSubject === 'JSON' || expSubject === 'Header') && (
                            <input
                              aria-label="Target path or header"
                              value={expPath}
                              onChange={(e) => setExpPath(e.target.value)}
                              placeholder={expSubject === 'JSON' ? '$.data.id' : 'Header name'}
                              className="min-w-[110px] flex-1 rounded border border-border bg-background px-2 py-1 font-mono outline-none"
                            />
                          )}

                          <select
                            aria-label="Expectation operator"
                            value={expOp}
                            onChange={(e) => setExpOp(e.target.value as typeof expOp)}
                            className="rounded border border-border bg-background px-2 py-1 outline-none"
                          >
                            <option value="equals">equals</option>
                            <option value="exists">exists</option>
                            <option value="contains">contains</option>
                            <option value="is less than">is less than</option>
                          </select>

                          {expOp !== 'exists' && (
                            <input
                              aria-label="Expected value"
                              autoFocus
                              value={expValue}
                              onChange={(e) => setExpValue(e.target.value)}
                              placeholder="Expected value"
                              className="min-w-[110px] flex-1 rounded border border-border bg-background px-2 py-1 font-mono outline-none"
                            />
                          )}

                          <div className="ml-auto flex items-center gap-1">
                            <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => setAddingExpectStepId(null)}>Cancel</Button>
                            <Button type="button" size="sm" className="h-7 px-2.5 text-[11px]" onClick={() => commitExpectation(step)}>Add</Button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5 border-t border-border pt-2">
                      <div className="flex items-center justify-between text-[11px] font-medium">
                        <span className="uppercase tracking-wider text-muted-foreground">Save from response</span>
                        <button type="button" onClick={() => openAddExtraction(step.id)} className="inline-flex items-center gap-1 text-success hover:underline">
                          <Plus className="size-3.5" />
                          <span>Save variable</span>
                        </button>
                      </div>
                      {step.extractions.map((ext) => (
                        <div key={ext.id} className="group flex items-center justify-between gap-2 rounded border border-border bg-muted/40 px-2.5 py-1 font-mono text-[11px]">
                          <div className="flex items-center gap-2">
                            <span>{ext.path}</span>
                            <span className="text-muted-foreground">→</span>
                            <span className="rounded-sm bg-success/15 px-1.5 py-0.5 text-success">{`{{${ext.variable}}}`}</span>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove variable ${ext.variable}`}
                            onClick={() => removeExtraction(step, ext.id)}
                            className="rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus:opacity-100"
                          >
                            <X className="size-3.5" />
                          </button>
                        </div>
                      ))}

                      {addingExtractStepId === step.id && (
                        <div
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') setAddingExtractStepId(null);
                            if (e.key === 'Enter') { e.preventDefault(); commitExtraction(step); }
                          }}
                          className="flex flex-wrap items-center gap-1.5 rounded border border-success/40 bg-muted/40 p-2 text-[11px]"
                        >
                          <input
                            aria-label="JSONPath to extract"
                            autoFocus
                            value={extractPath}
                            onChange={(e) => setExtractPath(e.target.value)}
                            placeholder="$.data.id"
                            className="min-w-[120px] flex-1 rounded border border-border bg-background px-2 py-1 font-mono outline-none"
                          />
                          <span className="text-muted-foreground">→</span>
                          <input
                            aria-label="Variable name"
                            value={extractVar}
                            onChange={(e) => setExtractVar(e.target.value)}
                            placeholder="variableName"
                            className="min-w-[110px] flex-1 rounded border border-border bg-background px-2 py-1 font-mono outline-none"
                          />
                          <div className="ml-auto flex items-center gap-1">
                            <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => setAddingExtractStepId(null)}>Cancel</Button>
                            <Button type="button" size="sm" className="h-7 px-2.5 text-[11px]" onClick={() => commitExtraction(step)}>Save</Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </details>
                );
              })}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button type="button" size="sm" variant="outline" className="border-success/40 bg-success/15 text-success hover:bg-success/20" onClick={addStep}>
                  <Plus className="size-4" />
                  Add API Step
                </Button>
                <Button type="button" size="sm" variant="outline">
                  <Library className="size-4" />
                  Add from Library
                </Button>
              </div>
            </div>
          )}

          {centerTab === 'data' && (
            <div className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Data-Driven Parameters</span>
                <Button type="button" size="sm" variant="outline" className="h-7 px-2.5 text-[11px]">Import CSV</Button>
              </div>
              <div className="overflow-hidden rounded border border-border bg-card font-mono text-[11px]">
                <table className="w-full border-collapse text-left">
                  <thead className="border-b border-border bg-muted/40">
                    <tr><th className="px-3 py-2">role</th><th className="px-3 py-2">expectedStatus</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    <tr><td className="px-3 py-2">qa_lead</td><td className="px-3 py-2">201</td></tr>
                    <tr><td className="px-3 py-2">viewer</td><td className="px-3 py-2">201</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {centerTab === 'settings' && (
            <div className="p-4">
              <div className="grid grid-cols-2 gap-4 rounded border border-border bg-card p-4">
                <div>
                  <label htmlFor="api-timeout" className="mb-1 block text-xs font-medium">Step Timeout (ms)</label>
                  <input id="api-timeout" type="number" defaultValue={10000} className="w-full rounded border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px]" />
                </div>
                <div>
                  <label htmlFor="api-retries" className="mb-1 block text-xs font-medium">Retries</label>
                  <input id="api-retries" type="number" defaultValue={1} className="w-full rounded border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px]" />
                </div>
              </div>
            </div>
          )}

          {centerTab === 'preconditions' && (
            <div className="p-4">
              <div className="rounded border border-border bg-card p-4 text-xs">
                Hook: <span className="font-mono">beforeEach</span> — Obtain <span className="font-mono text-success">{'{{apiAdminKey}}'}</span>
              </div>
            </div>
          )}
        </section>

        {/* Right Panel: Result */}
        <aside aria-label="Ringkasan test case" className="flex w-full shrink-0 flex-col border-t border-border bg-muted/30 lg:w-[45%] lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between border-b border-border bg-card px-4 py-2.5">
            <span className="text-sm font-semibold">Ringkasan</span>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{steps.length} step</span>
          </div>

          <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded border border-border bg-card p-2">
                <p className="text-lg font-semibold tabular-nums">{steps.length}</p>
                <p className="text-[11px] text-muted-foreground">Step</p>
              </div>
              <div className="rounded border border-border bg-card p-2">
                <p className="text-lg font-semibold tabular-nums">{allExpectations.length}</p>
                <p className="text-[11px] text-muted-foreground">Assertion</p>
              </div>
              <div className="rounded border border-border bg-card p-2">
                <p className="text-lg font-semibold tabular-nums">{allExtractions.length}</p>
                <p className="text-[11px] text-muted-foreground">Extraction</p>
              </div>
            </div>

            {steps.length === 0 ? (
              <p className="text-xs text-muted-foreground">Belum ada step API. Tambahkan step di editor.</p>
            ) : steps.map((step, index) => (
              <section key={step.id} className="flex flex-col gap-1.5 rounded border border-border bg-card p-3 text-xs">
                <header className="flex flex-wrap items-center gap-2">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-muted font-mono text-[10px]">{index + 1}</span>
                  <span className="font-medium">{step.name}</span>
                  <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${methodBadgeClass[step.method]}`}>{step.method}</span>
                  <code className="truncate text-[11px] text-muted-foreground">{step.url}</code>
                </header>
                {step.expectations.length > 0 && (
                  <ul className="flex flex-col gap-0.5 pl-7 text-[11px] text-muted-foreground">
                    {step.expectations.map((expectation) => <li key={expectation.id}>Assertion: {expectation.text}</li>)}
                  </ul>
                )}
                {step.extractions.length > 0 && (
                  <ul className="flex flex-col gap-0.5 pl-7 font-mono text-[11px] text-success">
                    {step.extractions.map((extraction) => <li key={extraction.id}>{`{{${extraction.variable}}}`} ← {extraction.path}</li>)}
                  </ul>
                )}
              </section>
            ))}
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
          <Button type="button" variant="outline" size="sm" className="border-success/40 bg-success/10 text-success hover:bg-success/15" onClick={() => void save('Ready')} disabled={saving}>
            <Play className="size-3.5" />
            Save &amp; Run
          </Button>
          <Button type="button" size="sm" onClick={() => void save()} disabled={saving}>{saving ? 'Menyimpan…' : 'Save'}</Button>
        </div>
      </footer>
    </div>
  );
}
