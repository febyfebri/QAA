import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, CircleDot, Crosshair, Globe, GripVertical,
  Library, Link2, Lock, Monitor, MoreVertical, Play, Plus,
  RefreshCw, Smartphone, Tablet, Upload,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { ApiCaseEditor } from './components/api-case-editor';
import { caseSuites } from './test-cases-data';

type Step = { id: number; action: string; target: string; value: string; expected: string; enabled: boolean };

const actions = ['Navigate', 'Click', 'Type', 'Select', 'Assert Text', 'Assert Visible', 'Wait', 'Screenshot', 'Custom Script'];

const initialSteps: Step[] = [
  { id: 1, action: 'Navigate', target: 'https://staging.acme.shop/checkout', value: '', expected: 'Checkout page loads (HTTP 200)', enabled: true },
  { id: 2, action: 'Type', target: '[data-testid="promo-input"]', value: 'SAVE20', expected: 'Code entered', enabled: true },
  { id: 3, action: 'Click', target: '[data-testid="apply-promo-btn"]', value: '', expected: 'Discount row appears', enabled: true },
  { id: 4, action: 'Assert Text', target: '[data-testid="order-total"]', value: '$79.20', expected: '20% discount applied', enabled: true },
];

const selectorSuggestions = [
  { kind: 'data-testid', value: '[data-testid="apply-promo-btn"]', highlight: true },
  { kind: 'role', value: 'role=button[name="Apply"]' },
  { kind: 'CSS', value: 'button.promo-submit-btn' },
  { kind: 'XPath', value: "//button[text()='Apply']" },
];

export function CreateTestCasePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const testType = params.get('type') === 'API' ? 'API' : 'UI';

  if (testType === 'API') {
    return (
      <AppShell pageTitle="New Test Case">
        <ApiCaseEditor />
      </AppShell>
    );
  }

  const [title, setTitle] = useState('Apply promo code SAVE20 on checkout');
  const [description, setDescription] = useState('Verifies promo code SAVE20 applies a 20% discount on the checkout order summary.');
  const [suite, setSuite] = useState(caseSuites[0] ?? 'Core E-Commerce');
  const [priority, setPriority] = useState('High');
  const [status, setStatus] = useState('Draft');
  const [owner, setOwner] = useState('SK');
  const [jiraKey, setJiraKey] = useState('QA-418');
  const [tags] = useState(['@checkout', '@promo']);

  const [centerTab, setCenterTab] = useState<'steps' | 'settings' | 'data' | 'preconditions'>('steps');
  const [editorMode, setEditorMode] = useState<'visual' | 'code'>('visual');
  const [drawerTab, setDrawerTab] = useState<'console' | 'network' | 'logs'>('console');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const [steps, setSteps] = useState<Step[]>(initialSteps);
  const [activeStepId, setActiveStepId] = useState(3);

  const updateStep = (id: number, patch: Partial<Step>) =>
    setSteps((current) => current.map((step) => (step.id === id ? { ...step, ...patch } : step)));

  const addStep = () => {
    const nextId = (steps.at(-1)?.id ?? 0) + 1;
    setSteps((current) => [...current, { id: nextId, action: 'Click', target: '', value: '', expected: '', enabled: true }]);
    setActiveStepId(nextId);
  };

  const generatedCode = `test('${title.replace(/'/g, "\\'")}', async ({ page }) => {\n${steps
    .filter((s) => s.enabled)
    .map((s) => {
      if (s.action === 'Navigate') return `  await page.goto('${s.target}');`;
      if (s.action === 'Type') return `  await page.locator('${s.target}').fill('${s.value}');`;
      if (s.action === 'Assert Text') return `  await expect(page.locator('${s.target}')).toHaveText('${s.value}');`;
      return `  await page.locator('${s.target}').click();`;
    })
    .join('\n')}\n});`;

  return (
    <AppShell pageTitle="New Test Case">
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
              <span>{testType}</span>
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
              <select aria-label="Suite" value={suite} onChange={(e) => setSuite(e.target.value)} className="cursor-pointer bg-transparent font-medium outline-none">
                {caseSuites.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>

            <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5">
              <span className="size-2 rounded-full bg-warning" aria-hidden="true" />
              <select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)} className="cursor-pointer bg-transparent font-medium outline-none">
                {['Low', 'Medium', 'High', 'Critical'].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </label>

            <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5">
              <span className="text-muted-foreground">Status:</span>
              <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="cursor-pointer bg-transparent font-medium outline-none">
                <option value="Draft">Draft</option>
                <option value="Ready">Ready</option>
              </select>
            </label>

            <div className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2">
              {tags.map((tag) => (
                <span key={tag} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{tag}</span>
              ))}
              <button type="button" className="px-1 text-[11px] font-medium text-primary hover:underline">+ Tag</button>
            </div>

            <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5">
              <span className="grid size-4 place-items-center rounded-full bg-primary text-[9px] font-medium text-primary-foreground">{owner}</span>
              <select aria-label="Owner" value={owner} onChange={(e) => setOwner(e.target.value)} className="cursor-pointer bg-transparent font-medium outline-none">
                <option value="SK">Sarah Kim</option>
                <option value="MC">Marcus Chen</option>
                <option value="ER">Elena Rostova</option>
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
                    <Button type="button" size="sm" variant="outline" className="h-7 border-destructive/30 bg-destructive/10 px-2.5 text-[11px] text-destructive hover:bg-destructive/15">
                      <CircleDot className="size-3.5" />
                      Record
                    </Button>
                    <Button type="button" size="sm" className="h-7 px-2.5 text-[11px]" onClick={addStep}>
                      <Plus className="size-3.5" />
                      Add Step
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="h-7 px-2.5 text-[11px]">
                      <Library className="size-3.5" />
                      Add from Library
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="h-7 border-primary/40 bg-primary/5 px-2.5 text-[11px] text-primary hover:bg-primary/10">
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
                              <button type="button" aria-label={`Run step ${idx + 1}`} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-primary">
                                <Play className="size-3.5" />
                              </button>
                              <button type="button" aria-label={`Step ${idx + 1} menu`} className="rounded p-1 text-muted-foreground hover:bg-muted">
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
                                <button type="button" aria-label={`Pick element for step ${idx + 1}`} className="rounded p-0.5 text-primary hover:bg-primary/10">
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
                  <pre className="overflow-x-auto rounded border border-border bg-card p-3 font-mono text-[11px] leading-relaxed">
                    {generatedCode}
                  </pre>
                )}
              </div>
            )}

            {centerTab === 'settings' && (
              <div className="p-4">
                <div className="grid grid-cols-1 gap-4 rounded border border-border bg-card p-4 sm:grid-cols-2">
                  <div>
                    <span className="mb-1.5 block text-xs font-medium">Browsers</span>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <label className="inline-flex items-center gap-1.5"><input type="checkbox" defaultChecked className="accent-primary" /> Chromium</label>
                      <label className="inline-flex items-center gap-1.5"><input type="checkbox" defaultChecked className="accent-primary" /> Firefox</label>
                      <label className="inline-flex items-center gap-1.5"><input type="checkbox" className="accent-primary" /> WebKit</label>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="case-viewport" className="mb-1 block text-xs font-medium">Viewport</label>
                    <select id="case-viewport" className="w-full rounded border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px]">
                      <option>1440 x 900 (Desktop)</option>
                      <option>768 x 1024 (Tablet)</option>
                      <option>390 x 844 (Mobile)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="case-timeout" className="mb-1 block text-xs font-medium">Timeout (ms)</label>
                    <input id="case-timeout" type="number" defaultValue={30000} className="w-full rounded border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px]" />
                  </div>
                  <div>
                    <label htmlFor="case-retries" className="mb-1 block text-xs font-medium">Retries</label>
                    <input id="case-retries" type="number" defaultValue={2} className="w-full rounded border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px]" />
                  </div>
                  <label className="flex cursor-pointer items-center justify-between border-t border-border pt-3 sm:col-span-2">
                    <span className="text-xs font-medium">Continue on failure</span>
                    <input type="checkbox" className="accent-primary" />
                  </label>
                </div>
              </div>
            )}

            {centerTab === 'data' && (
              <div className="flex flex-col gap-3 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Data-Driven Parameters</span>
                  <Button type="button" size="sm" variant="outline" className="h-7 px-2.5 text-[11px]">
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
          {testType === 'UI' && (
            <aside aria-label="Aside Browser" className="flex w-full shrink-0 flex-col border-t border-border bg-muted/30 lg:w-[45%] lg:border-l lg:border-t-0">
              <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/60 px-2 pt-1.5">
                <div className="flex items-center gap-1.5 rounded-t border border-b-0 border-border bg-card px-2.5 py-1 text-[11px] font-medium">
                  <Lock className="size-3 text-primary" />
                  <span>Acme Checkout</span>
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
                <button type="button" aria-label="Back" className="rounded p-1 text-muted-foreground hover:bg-muted"><ArrowLeft className="size-3.5" /></button>
                <button type="button" aria-label="Forward" className="rounded p-1 text-muted-foreground hover:bg-muted"><ArrowRight className="size-3.5" /></button>
                <button type="button" aria-label="Refresh" className="rounded p-1 text-muted-foreground hover:bg-muted"><RefreshCw className="size-3.5" /></button>
                <div className="flex-1 truncate rounded border border-border bg-muted/40 px-2 py-1 font-mono text-[11px]">
                  https://staging.acme.shop/checkout
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-3 bg-card p-4">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="text-sm font-semibold">Order Summary</span>
                  <span className="font-mono text-[11px] text-muted-foreground">2 items</span>
                </div>
                <div className="flex flex-col gap-1.5 text-xs">
                  <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="font-mono tabular-nums">$99.00</span></div>
                  <div className="flex justify-between text-success"><span>Promo (SAVE20)</span><span className="font-mono tabular-nums">-$19.80</span></div>
                  <div className="flex justify-between border-t border-border pt-1.5 text-sm font-semibold"><span>Total</span><span className="font-mono tabular-nums">$79.20</span></div>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 rounded border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px]">SAVE20</div>
                    <div className="rounded bg-primary px-3 py-1.5 text-[11px] font-medium text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-card">
                      Apply
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 rounded border border-primary bg-card p-2 shadow-lg">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-primary">Selector suggestions</span>
                      <span className="rounded-sm bg-success/15 px-1.5 py-0.5 font-medium text-success">Unique match</span>
                    </div>
                    {selectorSuggestions.map(({ kind, value, highlight }) => (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => updateStep(activeStepId, { target: value })}
                        className={`flex items-center justify-between gap-2 rounded px-2 py-1 text-left text-[11px] transition-colors ${
                          highlight ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-muted'
                        }`}
                      >
                        <span className="text-muted-foreground">{kind}</span>
                        <span className={`truncate font-mono ${highlight ? 'text-primary' : ''}`}>{value}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col border-t border-border bg-muted/30">
                <div role="tablist" aria-label="Aside browser drawer" className="flex items-center gap-4 border-b border-border px-3">
                  {(['console', 'network', 'logs'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={drawerTab === tab}
                      onClick={() => setDrawerTab(tab)}
                      className={`border-b-2 py-1.5 text-[11px] font-medium capitalize ${
                        drawerTab === tab ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-1 p-2 font-mono text-[11px] text-muted-foreground">
                  {drawerTab === 'console' && (
                    <>
                      <div><span className="text-success">[info]</span> Promo code SAVE20 validated (20% off)</div>
                      <div><span className="text-primary">[picker]</span> Selected [data-testid="apply-promo-btn"]</div>
                    </>
                  )}
                  {drawerTab === 'network' && <div><span className="text-success">200</span> POST /v2/cart/apply-promo · 84ms</div>}
                  {drawerTab === 'logs' && <div>13:55:12 · Aside Browser ready (Chromium 131)</div>}
                </div>
              </div>
            </aside>
          )}
        </div>

        {/* Sticky Bottom Bar */}
        <footer className="flex h-12 shrink-0 items-center justify-between gap-3 border-t border-border bg-card px-5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="size-2 rounded-full bg-success" aria-hidden="true" />
            <span>Autosaved just now</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => navigate('/test-cases')}>Cancel</Button>
            <Button type="button" variant="outline" size="sm" onClick={() => navigate('/test-cases')}>Save Draft</Button>
            <Button type="button" variant="outline" size="sm" className="border-primary/40 bg-primary/5 text-primary hover:bg-primary/10" onClick={() => navigate('/test-cases')}>
              <Play className="size-3.5" />
              Save &amp; Run
            </Button>
            <Button type="button" size="sm" onClick={() => navigate('/test-cases')}>Save</Button>
          </div>
        </footer>
      </div>
    </AppShell>
  );
}
