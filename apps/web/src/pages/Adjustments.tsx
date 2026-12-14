// SPDX-License-Identifier: GPL-3.0-or-later
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { api, errMsg } from '../lib/api.ts';
import { dt, money, qty } from '../lib/format.ts';
import { toast, useApp } from '../lib/store.ts';
import { ProductSearch } from '../components/ProductSearch.tsx';
import { Alert, Button, Field, Modal, PageHeader, QtyInput, Select, Table, Textarea, cx } from '../components/ui.tsx';

export const REASON_LABEL: Record<string, string> = { damaged: 'Hư hỏng / hết hạn', lost: 'Mất hàng', internal_use: 'Dùng nội bộ', other: 'Khác' };

export default function Adjustments() {
  const can = useApp((s) => s.can);
  const [open, setOpen] = useState(false);
  const list = useQuery({ queryKey: ['adjustments'], queryFn: () => api.get<any[]>('/inventory/adjustments') });
  return (
    <div>
      <PageHeader
        title="Xuất hủy / điều chỉnh kho"
        actions={
          can('inventory.adjust') && (
            <Button onClick={() => setOpen(true)}>
              <Plus size={16} /> Tạo phiếu
            </Button>
          )
        }
      >
        Ghi nhận hàng hỏng, mất, dùng nội bộ. Để sửa lệch tồn diện rộng, dùng Kiểm kê.
      </PageHeader>
      <Table
        rows={list.data ?? []}
        rowKey={(r) => r.id}
        columns={[
          { key: 'n', header: 'Số phiếu', render: (r) => <span className="font-mono">{r.adjNo}</span> },
          { key: 't', header: 'Thời gian', render: (r) => dt(r.confirmedAt) },
          { key: 'r', header: 'Lý do', render: (r) => REASON_LABEL[r.reason] ?? r.reason },
          { key: 's', header: 'Nội dung', render: (r) => <span className="text-xs">{r.summary}</span> },
          { key: 'v', header: 'Giá trị (vốn)', align: 'right', render: (r) => money(r.valueMinor) },
          { key: 'u', header: 'Người tạo', render: (r) => r.createdBy },
          { key: 'no', header: 'Ghi chú', render: (r) => r.note ?? '' },
        ]}
      />
      {open && <AdjustmentForm onClose={() => setOpen(false)} />}
    </div>
  );
}

function AdjustmentForm({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [reason, setReason] = useState('damaged');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<{ variantId: string; name: string; unitName: string; allowDecimal: boolean; stock: number; sign: 1 | -1; qty: number | null }[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setErr(null);
    if (!items.length || items.some((i) => !i.qty)) return setErr('Nhập số lượng cho mọi dòng');
    setBusy(true);
    try {
      const r = await api.post<any>('/inventory/adjustments', { reason, note: note || null, items: items.map((i) => ({ variantId: i.variantId, qtyDeltaMilli: i.sign * i.qty! })) });
      toast(`Đã tạo phiếu ${r.adjNo}`);
      void qc.invalidateQueries({ queryKey: ['adjustments'] });
      void qc.invalidateQueries({ queryKey: ['balances'] });
      onClose();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      title="Phiếu xuất hủy / điều chỉnh"
      footer={
        <Button onClick={() => void save()} loading={busy}>
          Xác nhận
        </Button>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Lý do">
            <Select value={reason} onChange={(e) => setReason(e.target.value)}>
              {Object.entries(REASON_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ghi chú">
            <Textarea rows={1} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
        <ProductSearch
          baseOnly
          onPick={(p) => !items.some((i) => i.variantId === p.variantId) && setItems([...items, { variantId: p.variantId, name: p.name, unitName: p.baseUnitName, allowDecimal: p.units.find((u) => u.isBase)?.allowDecimal ?? false, stock: p.qtyOnHandMilli, sign: -1, qty: 1000 }])}
        />
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-slate-500">
            <tr>
              <th>Sản phẩm</th>
              <th className="text-right">Tồn</th>
              <th className="w-32">Hướng</th>
              <th className="w-32">Số lượng</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={it.variantId} className="border-t border-slate-100">
                <td className="py-1.5">{it.name}</td>
                <td className="text-right tabular">
                  {qty(it.stock)} {it.unitName}
                </td>
                <td className="pl-2">
                  <Select className={cx('h-8', it.sign < 0 ? 'text-red-600' : 'text-emerald-600')} value={it.sign} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, sign: Number(e.target.value) as 1 | -1 } : x)))}>
                    <option value={-1}>Giảm (xuất)</option>
                    <option value={1}>Tăng</option>
                  </Select>
                </td>
                <td className="pl-2">
                  <QtyInput value={it.qty} allowDecimal={it.allowDecimal} className="h-8" onChange={(v) => setItems(items.map((x, j) => (j === i ? { ...x, qty: v } : x)))} />
                </td>
                <td>
                  <button className="text-slate-400 hover:text-red-600" onClick={() => setItems(items.filter((_, j) => j !== i))}>
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {err && <Alert kind="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
