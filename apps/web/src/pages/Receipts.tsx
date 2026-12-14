// SPDX-License-Identifier: GPL-3.0-or-later
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { Plus, Tag, Trash2 } from 'lucide-react';
import { lineGross } from '@pos/shared';
import { api, errMsg } from '../lib/api.ts';
import { dt, money, qty } from '../lib/format.ts';
import { toast, useApp } from '../lib/store.ts';
import { confirmDialog } from '../components/dialogs.tsx';
import { ProductSearch } from '../components/ProductSearch.tsx';
import { Alert, Badge, Button, Field, Modal, MoneyInput, PageHeader, QtyInput, Select, Table, Textarea } from '../components/ui.tsx';

const STATUS: Record<string, [string, 'slate' | 'green' | 'red']> = { draft: ['Nháp', 'slate'], confirmed: ['Đã nhập kho', 'green'], cancelled: ['Đã hủy', 'red'] };

export default function Receipts() {
  const can = useApp((s) => s.can);
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState<string | 'new' | null>(null);
  const list = useQuery({ queryKey: ['receipts', status], queryFn: () => api.get<any[]>(`/inventory/receipts?status=${status}&limit=200`) });
  return (
    <div>
      <PageHeader
        title="Nhập hàng"
        actions={
          can('inventory.receive') && (
            <Button onClick={() => setOpen('new')}>
              <Plus size={16} /> Tạo phiếu nhập
            </Button>
          )
        }
      />
      <div className="mb-3">
        <Select className="w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          <option value="draft">Nháp</option>
          <option value="confirmed">Đã nhập kho</option>
          <option value="cancelled">Đã hủy</option>
        </Select>
      </div>
      <Table
        rows={list.data ?? []}
        rowKey={(r) => r.id}
        onRow={(r) => setOpen(r.id)}
        columns={[
          { key: 'n', header: 'Số phiếu', render: (r) => <span className="font-mono">{r.receiptNo ?? '(nháp)'}</span> },
          { key: 'd', header: 'Ngày nhập', render: (r) => dt(r.receivedAt) },
          { key: 's', header: 'Nhà cung cấp', render: (r) => r.supplierName ?? '' },
          { key: 'i', header: 'Số dòng', align: 'right', render: (r) => r.itemCount },
          { key: 't', header: 'Tổng tiền', align: 'right', render: (r) => <b>{money(r.totalMinor)}</b> },
          { key: 'st', header: '', render: (r) => <Badge color={STATUS[r.status]?.[1]}>{STATUS[r.status]?.[0] ?? r.status}</Badge> },
        ]}
      />
      {open && <ReceiptEditor id={open === 'new' ? null : open} onClose={() => setOpen(null)} />}
    </div>
  );
}

interface Item {
  productUnitId: string;
  productName: string;
  sku: string;
  unitName: string;
  allowDecimal: boolean;
  qtyMilli: number | null;
  unitCostMinor: number | null;
}

function ReceiptEditor({ id, onClose }: { id: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const nav = useNavigate();
  const can = useApp((s) => s.can);
  const [rid, setRid] = useState(id);
  const detail = useQuery({ queryKey: ['receipt', rid], queryFn: () => api.get<any>(`/inventory/receipts/${rid}`), enabled: !!rid });
  const suppliers = useQuery({ queryKey: ['suppliers'], queryFn: () => api.get<any[]>('/suppliers') });
  const [items, setItems] = useState<Item[] | null>(id ? null : []);
  const [supplierId, setSupplierId] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (detail.data && items === null) {
    setItems(detail.data.items.map((i: any) => ({ ...i })));
    setSupplierId(detail.data.supplierId ?? '');
    setNote(detail.data.note ?? '');
  }
  const status = detail.data?.status ?? 'draft';
  const editable = status === 'draft' && can('inventory.receive');
  const total = (items ?? []).reduce((s, i) => s + (i.qtyMilli && i.unitCostMinor !== null ? lineGross(i.qtyMilli, i.unitCostMinor) : 0), 0);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['receipts'] });
    void qc.invalidateQueries({ queryKey: ['receipt'] });
    void qc.invalidateQueries({ queryKey: ['products'] });
    void qc.invalidateQueries({ queryKey: ['balances'] });
  };

  const save = async (): Promise<string | null> => {
    setErr(null);
    if (!items?.length) {
      setErr('Phiếu chưa có hàng');
      return null;
    }
    if (items.some((i) => !i.qtyMilli || i.unitCostMinor === null)) {
      setErr('Nhập đủ số lượng và giá nhập cho mọi dòng');
      return null;
    }
    const body = { supplierId: supplierId || null, note: note || null, items: items.map((i) => ({ productUnitId: i.productUnitId, qtyMilli: i.qtyMilli!, unitCostMinor: i.unitCostMinor! })) };
    const r = rid ? await api.put<any>(`/inventory/receipts/${rid}`, body) : await api.post<any>('/inventory/receipts', body);
    setRid(r.id);
    return r.id as string;
  };
  const act = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      size="xl"
      onClose={onClose}
      title={detail.data?.receiptNo ? `Phiếu nhập ${detail.data.receiptNo}` : 'Phiếu nhập hàng'}
      footer={
        <>
          {status === 'draft' && rid && can('inventory.receive') && (
            <Button
              variant="ghost"
              onClick={() =>
                void act(async () => {
                  if (!(await confirmDialog('Hủy phiếu nháp?', 'Phiếu sẽ chuyển sang trạng thái đã hủy.', 'Hủy phiếu', true))) return;
                  await api.post(`/inventory/receipts/${rid}/cancel`);
                  refresh();
                  onClose();
                })
              }
            >
              Hủy phiếu
            </Button>
          )}
          {status === 'confirmed' && can('labels.print') && (
            <Button variant="outline" onClick={() => nav(`/labels?receipt=${rid}`)}>
              <Tag size={16} /> In tem cho phiếu này
            </Button>
          )}
          {editable && (
            <>
              <Button
                variant="outline"
                loading={busy}
                onClick={() =>
                  void act(async () => {
                    if (await save()) {
                      toast('Đã lưu nháp');
                      refresh();
                    }
                  })
                }
              >
                Lưu nháp
              </Button>
              <Button
                loading={busy}
                onClick={() =>
                  void act(async () => {
                    if (!(await confirmDialog('Xác nhận nhập kho?', `Tổng ${money(total)}. Sau khi xác nhận, tồn kho và giá vốn sẽ được cập nhật và phiếu không sửa được nữa.`, 'Nhập kho'))) return;
                    const saved = await save();
                    if (!saved) return;
                    const r = await api.post<any>(`/inventory/receipts/${saved}/confirm`);
                    toast(`Đã nhập kho ${r.receiptNo}`);
                    refresh();
                    onClose();
                  })
                }
              >
                Xác nhận nhập kho
              </Button>
            </>
          )}
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Nhà cung cấp">
            <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} disabled={!editable}>
              <option value="">— Không chọn —</option>
              {suppliers.data?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ghi chú">
            <Textarea rows={1} value={note} onChange={(e) => setNote(e.target.value)} disabled={!editable} />
          </Field>
        </div>
        {editable && (
          <ProductSearch
            onPick={(p, u) =>
              setItems((its) => [
                ...(its ?? []),
                { productUnitId: u.id, productName: p.name, sku: p.sku, unitName: u.unitName, allowDecimal: u.allowDecimal, qtyMilli: 1000, unitCostMinor: p.avgCostMinor * u.factor || null },
              ])
            }
          />
        )}
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-slate-500">
            <tr>
              <th className="py-1">Sản phẩm</th>
              <th>ĐV</th>
              <th className="w-32 text-right">Số lượng</th>
              <th className="w-40 text-right">Giá nhập / ĐV</th>
              <th className="w-36 text-right">Thành tiền</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {(items ?? []).map((it, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="py-1.5">
                  {it.productName} <span className="text-xs text-slate-400">{it.sku}</span>
                </td>
                <td>{it.unitName}</td>
                <td className="pl-2">
                  {editable ? (
                    <QtyInput value={it.qtyMilli} allowDecimal={it.allowDecimal} onChange={(v) => setItems(items!.map((x, j) => (j === i ? { ...x, qtyMilli: v } : x)))} className="h-8" />
                  ) : (
                    <div className="text-right tabular">{qty(it.qtyMilli)}</div>
                  )}
                </td>
                <td className="pl-2">
                  {editable ? (
                    <MoneyInput value={it.unitCostMinor} onChange={(v) => setItems(items!.map((x, j) => (j === i ? { ...x, unitCostMinor: v } : x)))} className="h-8" />
                  ) : (
                    <div className="text-right tabular">{money(it.unitCostMinor)}</div>
                  )}
                </td>
                <td className="text-right tabular">{it.qtyMilli && it.unitCostMinor !== null ? money(lineGross(it.qtyMilli, it.unitCostMinor)) : ''}</td>
                <td>
                  {editable && (
                    <button className="text-slate-400 hover:text-red-600" onClick={() => setItems(items!.filter((_, j) => j !== i))}>
                      <Trash2 size={16} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-300 font-bold">
              <td colSpan={4} className="py-2 text-right">
                Tổng tiền hàng
              </td>
              <td className="text-right tabular">{money(total)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
        {detail.data?.confirmedAt && <div className="text-xs text-slate-500">Nhập kho lúc {dt(detail.data.confirmedAt)} bởi {detail.data.createdBy}</div>}
        {err && <Alert kind="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
