// SPDX-License-Identifier: GPL-3.0-or-later
import { daysAgoIso, monthStartIso, todayIso } from '../lib/format.ts';
import { Button, Input } from './ui.tsx';

export interface Range {
  from: string;
  to: string;
}
export const todayRange = (): Range => ({ from: todayIso(), to: todayIso() });

export function DateRange({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  const presets: [string, () => Range][] = [
    ['Hôm nay', () => todayRange()],
    ['Hôm qua', () => ({ from: daysAgoIso(1), to: daysAgoIso(1) })],
    ['7 ngày', () => ({ from: daysAgoIso(6), to: todayIso() })],
    ['Tháng này', () => ({ from: monthStartIso(), to: todayIso() })],
    ['30 ngày', () => ({ from: daysAgoIso(29), to: todayIso() })],
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input type="date" className="w-40" value={value.from} max={value.to} onChange={(e) => e.target.value && onChange({ ...value, from: e.target.value })} />
      <span className="text-slate-400">→</span>
      <Input type="date" className="w-40" value={value.to} min={value.from} onChange={(e) => e.target.value && onChange({ ...value, to: e.target.value })} />
      {presets.map(([label, f]) => (
        <Button key={label} size="sm" variant="outline" onClick={() => onChange(f())}>
          {label}
        </Button>
      ))}
    </div>
  );
}

export const rangeQs = (r: Range) => `from=${r.from}&to=${r.to}`;
