import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, CheckCircle2, Circle, CircleDot,
  Copy, FileText, FileUp, Globe, PanelLeft, Plug, X, Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { CaseItem } from '../test-cases-data';

const typeOptions = [
  {
    type: 'UI' as const,
    title: 'UI Test',
    description: 'Test user flows in a real browser',
    chips: ['Click', 'Type', 'Assert', 'Screenshot'],
    footerText: 'Includes Aside Browser',
    Icon: Globe,
    FooterIcon: PanelLeft,
    iconBg: 'bg-primary/10 text-primary',
    footerColor: 'text-primary',
  },
  {
    type: 'API' as const,
    title: 'API Test',
    description: 'Test endpoints without a browser',
    chips: ['Request', 'Assertions', 'Chaining'],
    footerText: 'No browser needed',
    Icon: Plug,
    FooterIcon: Zap,
    iconBg: 'bg-success/15 text-success',
    footerColor: 'text-success',
  },
];

const startFromOptions = [
  { label: 'Record from browser', type: 'UI' as const, Icon: CircleDot, iconColor: 'text-destructive' },
  { label: 'Import from Postman/OpenAPI', type: 'API' as const, Icon: FileUp, iconColor: 'text-primary' },
  { label: 'Import from Gherkin/CSV', type: 'UI' as const, Icon: FileText, iconColor: 'text-muted-foreground' },
  { label: 'Duplicate existing', type: 'UI' as const, Icon: Copy, iconColor: 'text-muted-foreground' },
];

export function CreateCaseDialog({ open, onOpenChange, initialType = null }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialType?: CaseItem['type'] | null;
}) {
  const [selectedType, setSelectedType] = useState<CaseItem['type'] | null>(initialType);
  const closeButton = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    setSelectedType(initialType);

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onOpenChange(false); };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      previouslyFocused?.focus();
    };
  }, [open, initialType, onOpenChange]);

  if (!open) return null;

  const close = () => onOpenChange(false);
  const isDark = Boolean(document.querySelector('.dark'));
  const proceed = (type: CaseItem['type']) => {
    close();
    navigate(`/test-cases/new?type=${type}`);
  };

  return createPortal(
    <div className={isDark ? 'dark' : ''}>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 px-4 py-6 backdrop-blur-[1px]"
        onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-case-title"
          aria-describedby="create-case-subtitle"
          className="flex w-full max-w-[560px] flex-col rounded border border-border bg-popover text-popover-foreground shadow-2xl"
        >
          <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
            <div>
              <h2 id="create-case-title" className="text-base font-semibold leading-[22px]">Create Test Case</h2>
              <p id="create-case-subtitle" className="mt-0.5 text-xs text-muted-foreground">Choose how you want to test</p>
            </div>
            <Button ref={closeButton} type="button" variant="ghost" size="icon-sm" aria-label="Close modal" onClick={close}>
              <X className="size-5" />
            </Button>
          </header>

          <div className="flex flex-col gap-4 px-6 py-4">
            <div role="radiogroup" aria-label="Test case type" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {typeOptions.map(({ type, title, description: desc, chips, footerText, Icon, FooterIcon, iconBg, footerColor }) => {
                const isSelected = selectedType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedType(type)}
                    className={`flex flex-col justify-between gap-4 rounded border p-4 text-left transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border bg-muted/40 hover:border-primary hover:bg-primary/5'
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className={`grid size-10 place-items-center rounded ${iconBg}`}>
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        {isSelected
                          ? <CheckCircle2 className="size-5 text-primary" aria-hidden="true" />
                          : <Circle className="size-5 text-border" aria-hidden="true" />}
                      </div>
                      <div>
                        <div className="text-sm font-semibold">{title}</div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
                      </div>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {chips.map((chip) => (
                          <span key={chip} className="rounded-sm bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                            {chip}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className={`flex items-center gap-1.5 border-t border-border pt-2 text-[11px] font-medium ${footerColor}`}>
                      <FooterIcon className="size-3.5" aria-hidden="true" />
                      <span>{footerText}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <span className="text-[11px] font-medium text-muted-foreground">Or start from</span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {startFromOptions.map(({ label, type, Icon, iconColor }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => proceed(type)}
                    className="flex items-center gap-2 rounded border border-border bg-muted/40 px-2.5 py-2 text-left text-[11px] font-medium transition-colors hover:bg-muted"
                  >
                    <Icon className={`size-4 shrink-0 ${iconColor}`} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <footer className="flex items-center justify-end gap-2 rounded-b border-t border-border bg-muted/30 px-6 py-3">
            <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
            <Button type="button" disabled={!selectedType} onClick={() => selectedType && proceed(selectedType)}>
              <span>Continue</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </footer>
        </section>
      </div>
    </div>,
    document.body,
  );
}
