// SPDX-License-Identifier: GPL-3.0-or-later
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { api, download, errMsg } from '../lib/api.ts';
import { dt, money, qty, METHOD_LABEL } from '../lib/format.ts';
import { toast } from '../lib/store.ts';
import { DateRange, rangeQs, todayRange, type Range } from '../components/DateRange.tsx';
import { Button, PageHeader, Select, Stat, Table, Tabs } from '../components/ui.tsx';

type Kind = 'revenue' | 'debts' | 'voids';
const GROUPS: [string, string][] = [
  ['day', 'Theo ngày'],
  ['product', 'Theo sản phẩm'],
  ['category', 'Theo danh mục'],
  ['cashier', 'Theo thu ngân'],
  ['customer', 'Theo khách hàng'],
  ['payment', 'Theo hình thức thanh toán'],
];

export default function Reports() {
  const [kind, setKind] = useState<Kind>('revenue');
  const [range, setRange] = useState<Range>(todayRange());
  const [groupBy, setGroupBy] = useState('day');
  const qs = `${rangeQs(range)}&groupBy=${groupBy}`;
  const summary = useQuery({ queryKey: ['report-summary', range], queryFn: () => api.get<any>(`/reports/summary?${rangeQs(range)}`), enabled: kind === 'revenue' });
  const data = useQuery({ queryKey: ['report', kind, qs], queryFn: () => api.get<any[]>(`/reports/${kind}?${qs}`) });
  const exp = (format: 'xlsx' | 'csv') => download(`/reports/${kind}?${qs}&format=${format}`, `bao-cao.${format}`).catch((e) => toast(errMsg(e), 'error'));
  const s = summary.data;

  return (
    <div>
      <PageHeader
        title="Báo cáo"
        actions={
          <>
            <Button variant="outline" onClick={() => void exp('xlsx')}>
              <FileSpreadsheet size={16} /> Excel
            </Button>
            <Button variant="outline" onClick={() => void exp('csv')}>
              <FileText size={16} /> CSV
            </Button>
          </>
        }
      />
      <Tabs
        value={kind}
        onChange={setKind}
        items={[
          { value: 'revenue', label: 'Doanh thu & lãi gộp' },
          { value: 'debts', label: 'Công nợ khách hàng' },
          { value: 'voids', label: 'Đơn hủy' },
        ]}
      />
      {kind !== 'debts' && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <DateRange value={range} onChange={setRange} />
          {kind === 'revenue' && (
            <Select className="w-56" value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
              {GROUPS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          )}
        </div>
      )}
      {kind === 'revenue' && s && (
        <div className="mb-4 grid grid-cols-2 gap-2 md:gap-4 lg:grid-cols-4">
          <Stat label="Doanh thu thuần" value={money(s.netMinor)} sub={`${s.orders} đơn · gộp ${money(s.grossMinor)} · giảm ${money(s.discountMinor)}`} />
          <Stat label="Lãi gộp" value={money(s.grossProfitMinor)} sub={`Giá vốn ${money(s.cogsMinor)}`} tone="green" />
          <Stat label="Bán ghi nợ" value={money(s.debtSoldMinor)} sub={Object.entries(s.byPayment as Record<string, number>).map(([k, v]) => `${METHOD_LABEL[k] ?? k} ${money(v)}`).join(' · ')} />
          <Stat label="Đơn hủy" value={s.voidedCount} sub={money(s.voidedTotalMinor)} tone={s.voidedCount ? 'red' : undefined} />
        </div>
      )}
      {kind === 'revenue' && (
        <Table
          rows={data.data ?? []}
          rowKey={(r) => r.key}
          columns={[
            { key: 'l', header: GROUPS.find((g) => g[0] === groupBy)?.[1].replace('Theo ', '') ?? 'Nhóm', render: (r) => r.label },
            { key: 'o', header: 'Số đơn', align: 'right', render: (r) => r.orders },
            ...(groupBy === 'product' || groupBy === 'category' ? [{ key: 'q', header: 'Số lượng', align: 'right' as const, render: (r: any) => qty(r.qtyMilli) }] : []),
            { key: 'g', header: 'Doanh thu gộp', align: 'right', render: (r) => money(r.grossMinor) },
            { key: 'd', header: 'Giảm giá', align: 'right', render: (r) => money(r.discountMinor) },
            { key: 'n', header: 'Doanh thu thuần', align: 'right', render: (r) => <b>{money(r.netMinor)}</b> },
            ...(groupBy !== 'payment'
              ? [
                  { key: 'c', header: 'Giá vốn', align: 'right' as const, render: (r: any) => money(r.cogsMinor) },
                  { key: 'p', header: 'Lãi gộp', align: 'right' as const, render: (r: any) => <span className="text-emerald-700">{money(r.profitMinor)}</span> },
                ]
              : []),
          ]}
        />
      )}
      {kind === 'debts' && (
        <Table
          rows={data.data ?? []}
          rowKey={(r) => r.id}
          columns={[
            { key: 'c', header: 'Mã', render: (r) => r.code },
            { key: 'n', header: 'Khách hàng', render: (r) => r.name },
            { key: 'p', header: 'SĐT', render: (r) => r.phone ?? '' },
            { key: 'b', header: 'Dư nợ', align: 'right', render: (r) => <b className="text-red-600">{money(r.balanceMinor)}</b> },
            { key: 'l', header: 'Hạn mức', align: 'right', render: (r) => (r.creditLimitMinor === null ? '—' : money(r.creditLimitMinor)) },
            { key: 'a0', header: '< 30 ngày', align: 'right', render: (r) => money(r.aging.d0_30) },
            { key: 'a1', header: '30–60 ngày', align: 'right', render: (r) => money(r.aging.d30_60) },
            { key: 'a2', header: '> 60 ngày', align: 'right', render: (r) => <span className={r.aging.d60 ? 'font-semibold text-red-600' : ''}>{money(r.aging.d60)}</span> },
          ]}
        />
      )}
      {kind === 'voids' && (
        <Table
          rows={data.data ?? []}
          rowKey={(r) => r.id ?? r.invoiceNo}
          columns={[
            { key: 'n', header: 'Số phiếu', render: (r) => r.invoiceNo },
            { key: 's', header: 'Giờ bán', render: (r) => dt(r.soldAt) },
            { key: 'v', header: 'Giờ hủy', render: (r) => dt(r.voidedAt) },
            { key: 't', header: 'Giá trị', align: 'right', render: (r) => money(r.totalMinor) },
            { key: 'c', header: 'Thu ngân', render: (r) => r.cashierName },
            { key: 'b', header: 'Người hủy/duyệt', render: (r) => r.voidedBy },
            { key: 'r', header: 'Lý do', render: (r) => r.reason },
          ]}
        />
      )}
    </div>
  );
}
