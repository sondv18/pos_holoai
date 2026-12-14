// SPDX-License-Identifier: GPL-3.0-or-later
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import { api, errMsg } from '../lib/api.ts';
import { dt, money, qty, METHOD_LABEL } from '../lib/format.ts';
import { printSale } from '../lib/print.ts';
import { toast } from '../lib/store.ts';
import { DateRange, rangeQs, todayRange, type Range } from '../components/DateRange.tsx';
import { Alert, Badge, Button, Field, Input, Modal, PageHeader, Pager, Select, Table, Textarea } from '../components/ui.tsx';

export default function Sales() {
  const [range, setRange] = useState<Range>(todayRange());
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [offset, setOffset] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const list = useQuery({
    queryKey: ['sales', range, q, status, offset],
    queryFn: () => api.get<{ items: any[]; total: number }>(`/sales?${rangeQs(range)}&q=${encodeURIComponent(q)}&status=${status}&limit=50&offset=${offset}`),
  });
  return (
    <div>
      <PageHeader title="Đơn đã bán" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <DateRange
          value={range}
          onChange={(r) => {
            setRange(r);
            setOffset(0);
          }}
        />
        <Input className="w-56" placeholder="Số phiếu, tên/SĐT khách…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select className="w-40" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả</option>
          <option value="completed">Hoàn thành</option>
          <option value="voided">Đã hủy</option>
        </Select>
      </div>
      <Table
        rows={list.data?.items ?? []}
        rowKey={(r) => r.id}
        onRow={(r) => setOpenId(r.id)}
        columns={[
          { key: 'no', header: 'Số phiếu', render: (r) => <span className="font-mono">{r.invoiceNo}</span> },
          { key: 't', header: 'Thời gian', render: (r) => dt(r.soldAt) },
          { key: 'c', header: 'Khách hàng', render: (r) => r.customerName ?? 'Khách lẻ' },
          { key: 'u', header: 'Thu ngân', render: (r) => r.cashierName },
          { key: 'd', header: 'Ghi nợ', align: 'right', render: (r) => (r.debtMinor ? money(r.debtMinor) : '') },
          { key: 's', header: 'Tổng tiền', align: 'right', render: (r) => <b>{money(r.totalMinor)}</b> },
          { key: 'st', header: '', render: (r) => (r.status === 'voided' ? <Badge color="red">Đã hủy</Badge> : <Badge color="green">Hoàn thành</Badge>) },
        ]}
      />
      <Pager total={list.data?.total ?? 0} limit={50} offset={offset} onChange={setOffset} />
      {openId && <SaleDetail id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

export function SaleDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient();
  const s = useQuery({ queryKey: ['sale', id], queryFn: () => api.get(`/sales/${id}`) });
  const [voiding, setVoiding] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const d = s.data;
  const doVoid = async () => {
    setBusy(true);
    try {
      await api.post(`/sales/${id}/void`, { reason });
      toast('Đã hủy đơn, hàng đã được hoàn về kho');
      setVoiding(false);
      void qc.invalidateQueries({ queryKey: ['sale', id] });
      void qc.invalidateQueries({ queryKey: ['sales'] });
      void qc.invalidateQueries({ queryKey: ['shift-current'] });
    } catch (e) {
      toast(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      title={d ? `Đơn ${d.invoiceNo}` : 'Đơn hàng'}
      footer={
        d && (
          <>
            {d.status === 'completed' && (
              <Button variant="danger" onClick={() => setVoiding(true)}>
                Hủy đơn
              </Button>
            )}
            <Button variant="outline" onClick={() => void printSale(id, true)}>
              <Printer size={16} /> In lại
            </Button>
          </>
        )
      }
    >
      {d && (
        <div className="space-y-3 text-sm">
          {d.status === 'voided' && (
            <Alert kind="error">
              Đã hủy lúc {dt(d.voidedAt)} bởi {d.voidedBy}. Lý do: {d.voidReason}
            </Alert>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div>Thời gian: {dt(d.soldAt)}</div>
            <div>Thu ngân: {d.cashierName}</div>
            <div>Khách: {d.customerName ?? 'Khách lẻ'}</div>
            <div>Mã CK: {d.transferRef}</div>
          </div>
          <table className="w-full">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th>Hàng</th>
                <th className="text-right">SL</th>
                <th className="text-right">Đơn giá</th>
                <th className="text-right">Giảm</th>
                <th className="text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {d.items.map((i: any) => (
                <tr key={i.id} className="border-t border-slate-100">
                  <td className="py-1">
                    {i.name} <span className="text-slate-400">({i.unitName})</span>
                  </td>
                  <td className="text-right tabular">{qty(i.qtyMilli)}</td>
                  <td className="text-right tabular">{money(i.unitPriceMinor)}</td>
                  <td className="text-right tabular">{i.discountMinor ? money(i.discountMinor) : ''}</td>
                  <td className="text-right tabular">{money(i.lineTotalMinor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="ml-auto w-72 space-y-1">
            <div className="flex justify-between">
              <span>Tiền hàng</span>
              <span className="tabular">{money(d.grossMinor)}</span>
            </div>
            <div className="flex justify-between">
              <span>Giảm giá</span>
              <span className="tabular">{money(d.discountMinor)}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span>Tổng</span>
              <span className="tabular">{money(d.totalMinor)}</span>
            </div>
            {d.payments.map((p: any, i: number) => (
              <div key={i} className="flex justify-between text-slate-600">
                <span>
                  {p.kind === 'void_refund' ? 'Hoàn ' : ''}
                  {METHOD_LABEL[p.method] ?? p.method}
                </span>
                <span className="tabular">{money(p.amountMinor)}</span>
              </div>
            ))}
            {d.debtMinor > 0 && (
              <div className="flex justify-between text-red-600">
                <span>Ghi nợ</span>
                <span className="tabular">{money(d.debtMinor)}</span>
              </div>
            )}
          </div>
        </div>
      )}
      {voiding && (
        <Modal
          open
          size="sm"
          onClose={() => setVoiding(false)}
          title="Hủy đơn hàng"
          footer={
            <Button variant="danger" onClick={() => void doVoid()} loading={busy} disabled={reason.trim().length < 3}>
              Xác nhận hủy
            </Button>
          }
        >
          <div className="space-y-3">
            <Alert kind="warn">Chỉ hủy được đơn trong ngày và khi ca bán đơn đó còn mở. Hàng sẽ được hoàn kho, tiền mặt ghi nhận hoàn trả, công nợ được đảo.</Alert>
            <Field label="Lý do hủy *">
              <Textarea autoFocus rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
          </div>
        </Modal>
      )}
    </Modal>
  );
}
