import { CheckCheck, CircleX, Clock3, ListChecks } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { metrics } from '../dashboard-data';

const icons = { checklist: ListChecks, pass: CheckCheck, failed: CircleX, duration: Clock3 };
export function MetricCards() {
  return <section aria-label="Key metrics" className="grid grid-cols-2 gap-3 xl:grid-cols-4">{metrics.map((metric) => {
    const Icon = icons[metric.icon];
    return <Card key={metric.label} className="rounded-lg shadow-none"><CardContent className="flex flex-col gap-3 p-3"><div className="flex items-center justify-between text-xs text-muted-foreground"><span>{metric.label}</span><Icon className={metric.icon === 'failed' ? 'size-4 text-destructive' : metric.icon === 'pass' ? 'size-4 text-success' : 'size-4 text-primary'}/></div><div className="flex items-baseline justify-between gap-2"><strong className={metric.icon === 'failed' ? 'text-xl tabular-nums text-destructive' : 'text-xl tabular-nums'}>{metric.value}</strong><span className="font-mono text-[11px] text-success">{metric.change}</span></div></CardContent></Card>;
  })}</section>;
}
