import { AlertTriangle, CheckCircle2, CircleX, MoreHorizontal, Pencil, Play, Radio, Trash2, Webhook, Globe } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { CaseItem } from '../test-cases-data';

const statusTone: Record<CaseItem['status'], string> = { Ready: 'bg-success/15 text-success', Draft: 'bg-muted text-muted-foreground', Deprecated: 'bg-warning/20 text-warning' };
const resultTone: Record<CaseItem['result'], string> = { Passed: 'text-success', Failed: 'text-destructive', Flaky: 'text-warning', 'Not run': 'text-muted-foreground' };

export function CaseTable({ items, selected, onToggle, onToggleAll, onEdit, onDelete }: {
  items: CaseItem[]; selected: Set<string>; onToggle: (id: string, checked: boolean) => void; onToggleAll: (checked: boolean) => void;
  onEdit: (item: CaseItem) => void; onDelete: (item: CaseItem) => void;
}) {
  const allSelected = items.length > 0 && items.every(({ id }) => selected.has(id));
  return <div className="overflow-hidden rounded-lg border bg-card"><Table className="min-w-[1200px]"><TableHeader><TableRow className="bg-muted/50 hover:bg-muted/50"><TableHead className="w-10"><Checkbox aria-label="Select all visible test cases" checked={allSelected} onCheckedChange={(checked) => onToggleAll(checked === true)}/></TableHead><TableHead className="w-24">ID</TableHead><TableHead className="min-w-[260px]">Name</TableHead><TableHead className="w-20">Type</TableHead><TableHead className="w-40">Suite</TableHead><TableHead className="w-24">Priority</TableHead><TableHead className="w-24">Status</TableHead><TableHead className="w-36">Tags</TableHead><TableHead className="w-32">Last Result</TableHead><TableHead className="w-24">Last Run</TableHead><TableHead className="w-16">Owner</TableHead><TableHead className="w-28 text-right">Actions</TableHead></TableRow></TableHeader><TableBody>{items.map((item) => <CaseRow key={item.id} item={item} selected={selected.has(item.id)} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete}/>)}</TableBody></Table></div>;
}

function CaseRow({ item, selected, onToggle, onEdit, onDelete }: { item: CaseItem; selected: boolean; onToggle: (id: string, checked: boolean) => void; onEdit: (item: CaseItem) => void; onDelete: (item: CaseItem) => void }) {
  const TypeIcon = item.type === 'UI' ? Globe : Webhook;
  const ResultIcon = item.result === 'Passed' ? CheckCircle2 : item.result === 'Failed' ? CircleX : item.result === 'Flaky' ? AlertTriangle : Radio;
  return <TableRow data-state={selected ? 'selected' : undefined}>
    <TableCell><Checkbox aria-label={`Select ${item.key}`} checked={selected} onCheckedChange={(checked) => onToggle(item.id, checked === true)}/></TableCell>
    <TableCell><code className="text-[11px] text-muted-foreground">{item.key}</code></TableCell>
    <TableCell className="whitespace-normal"><span className="font-medium">{item.name}</span><p className="mt-0.5 max-w-[340px] text-xs text-muted-foreground">{item.description}</p></TableCell>
    <TableCell><Badge variant="outline" className="gap-1"><TypeIcon className="size-3"/>{item.type}</Badge></TableCell>
    <TableCell>{item.suite}</TableCell>
    <TableCell><Priority priority={item.priority}/></TableCell>
    <TableCell><Badge className={statusTone[item.status]}>{item.status}</Badge></TableCell>
    <TableCell><div className="flex max-w-36 gap-1 overflow-hidden">{item.tags.slice(0, 1).map((tag) => <Badge key={tag} variant="secondary" className="font-mono text-[10px]">{tag}</Badge>)}{item.tags.length > 1 && <Badge variant="outline">+{item.tags.length - 1}</Badge>}</div></TableCell>
    <TableCell><span className={`flex items-center gap-1 text-xs ${resultTone[item.result]}`}><ResultIcon className="size-3.5"/>{item.result}</span></TableCell>
    <TableCell><span className="block text-xs">{item.lastRun}</span><code className="text-[10px] text-muted-foreground">{item.duration}</code></TableCell>
    <TableCell><span title={item.owner} className="inline-flex size-6 items-center justify-center rounded-full bg-secondary text-[10px] font-medium text-secondary-foreground">{item.initials}</span></TableCell>
    <TableCell className="text-right"><div className="inline-flex items-center gap-0.5"><Button variant="ghost" size="icon-xs" aria-label={`Run ${item.key}`} disabled title="Run belum tersedia"><Play/></Button><Button variant="ghost" size="icon-xs" aria-label={`Edit ${item.key}`} onClick={() => onEdit(item)}><Pencil/></Button><RowMenu item={item} onDelete={onDelete}/></div></TableCell>
  </TableRow>;
}

function Priority({ priority }: { priority: CaseItem['priority'] }) {
  const color = priority === 'Critical' ? 'bg-destructive' : priority === 'High' ? 'bg-warning' : priority === 'Medium' ? 'bg-primary' : 'bg-muted-foreground';
  return <span className="inline-flex items-center gap-1.5 text-xs"><span className={`size-2 rounded-full ${color}`}/>{priority}</span>;
}


function RowMenu({ item, onDelete }: { item: CaseItem; onDelete: (item: CaseItem) => void }) {
  return <DropdownMenu><DropdownMenuTrigger aria-label={`More actions for ${item.key}`} render={<Button variant="ghost" size="icon-xs"/>}><MoreHorizontal/></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem disabled>Duplicate</DropdownMenuItem><DropdownMenuItem disabled>Move to suite</DropdownMenuItem><DropdownMenuItem disabled>Archive</DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuItem variant="destructive" onClick={() => onDelete(item)}><Trash2/>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu>;
}
