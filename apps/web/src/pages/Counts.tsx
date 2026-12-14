// SPDX-License-Identifier: GPL-3.0-or-later
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { normalizeSearch } from '@pos/shared';
import { api, ApiError, errMsg } from '../lib/api.ts';
import { dt, qty } from '../lib/format.ts';
import { toast, useApp } from '../lib/store.ts';
import { confirmDialog } from '../components/dialogs.tsx';
import { Alert, Badge, Button, Checkbox, Field, Input, Modal, PageHeader, QtyInput, Select, Table, Textarea } from '../components/ui.tsx';

export default function Counts() {
  const can = useApp((s) => s.can);
  const [open, setOpen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const list = useQuery({ queryKey: ['counts'], queryFn: () => api.get<any[]>('/inventory/counts') });
  return (
    <div>
      <PageHeader
        title="Kiểm kê"
        actions={
          can('inventory.count') && (
            <Button onClick={() => setCreating(true)}>
              <Plus size={16} /> Tạo phiếu kiểm kê
            </Button>
          )
        }
      >
        Đếm thực tế, hệ thống tự tính chênh lệch và điều chỉnh tồn khi chốt.
      </PageHeader>
      <Table
        rows={list.data ?? []}
        rowKey={(r) => r.id}
        onRow={(r) => setOpen(r.id)}
        columns={[
          { key: 'n', header: 'Số phiếu', render: (r) => <span className="font-mono">{r.countNo ?? '(đang đếm)'}</span> },
          { key: 's', header: 'Bắt đầu', render: (r) => dt(r.startedAt) },
          { key: 'c', header: 'Danh mục', render: (r) => r.categoryName ?? 'Tất cả' },
          { key: 'p', header: 'Đã đếm', align: 'right', render: (r) => `${r.countedCount}/${r.itemCount}` },
          { key: 'st', header: '', render: (r) => (r.status === 'confirmed' ? <Badge color="green">Đã chốt {dt(r.confirmedAt)}</Badge> : r.status === 'cancelled' ? <Badge color="red">Đã hủy</Badge> : <Badge color="amber">Đang đếm</Badge>) },
        ]}
      />
      {creating && (
        <CreateCount
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            setCreating(false);
            setOpen(id);
          }}
        />
      )}
      {open && <CountEditor id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function CreateCount({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const qc = useQueryClient();
  const cats = useQuery({ queryKey: ['categories'], queryFn: () => api.get<any[]>('/categories') });
  const [cat, setCat] = useState('');
  const [note, setNote] = useState('');
  const create = async () => {
    try {
      const c = await api.post<any>('/inventory/counts', { categoryId: cat || null, note: note || null });
      void qc.invalidateQueries({ queryKey: ['counts'] });
      onCreated(c.id);
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };
  return (
    <Modal open size="sm" onClose={onClose} title="Tạo phiếu kiểm kê" footer={<Button onClick={() => void create()}>Bắt đầu đếm</Button>}>
      <div className="space-y-3">
        <Field label="Phạm vi">
          <Select value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Toàn bộ hàng có theo dõi tồn</option>
            {cats.data?.map((c) => (
              <option key={c.id} value={c.id}>
                Danh mục: {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Ghi chú">
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <Alert kind="info">Nên kiểm kê ngoài giờ bán. Nếu có bán/nhập trong lúc đếm, hệ thống sẽ cảnh báo các mặt hàng bị ảnh hưởng.</Alert>
      </div>
    </Modal>
  );
}

function CountEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient();
  const can = useApp((s) => s.can);
  const c = useQuery({ queryKey: ['count', id], queryFn: () => api.get<any>(`/inventory/counts/${id}`) });
  const [counted, setCounted] = useState<Record<string, number | null>>({});
  const [filter, setFilter] = useState('');
  const [onlyUncounted, setOnlyUncounted] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = useRef(new Set<string>());
  const scanRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (c.data) {
      const m: Record<string, number | null> = {};
      for (const i of c.data.items) m[i.variantId] = i.countedQtyMilli;
      setCounted(m);
    }
  }, [c.data]);

  const open = c.data?.status === 'open' && can('inventory.count');
  const items = useMemo(() => {
    const f = normalizeSearch(filter);
    return (c.data?.items ?? []).filter((i: any) => (!f || normalizeSearch(`${i.name} ${i.sku} ${i.barcodes ?? ''}`).includes(f)) && (!onlyUncounted || counted[i.variantId] === null || counted[i.variantId] === undefined));
  }, [c.data, filter, onlyUncounted, counted]);

  const saveProgress = async () => {
    if (!dirty.current.size) return;
    const payload = [...dirty.current].map((v) => ({ variantId: v, countedQtyMilli: counted[v] ?? null }));
    await api.patch(`/inventory/counts/${id}/items`, { items: payload });
    dirty.current.clear();
  };
  const setQty = (v: string, q: number | null) => {
    dirty.current.add(v);
    setCounted((m) => ({ ...m, [v]: q }));
  };
  // Quét mã vạch: +1 cho mặt hàng
  const onScan = (code: string) => {
    const it = c.data?.items.find((i: any) => (i.barcodes ?? '').split(',').includes(code) || i.sku === code);
    if (!it) return toast(`Không có "${code}" trong phiếu kiểm kê`, 'error');
    setQty(it.variantId, (counted[it.variantId] ?? 0) + 1000);
    setFilter('');
    toast(`${it.name}: ${qty((counted[it.variantId] ?? 0) + 1000)}`, 'info');
  };

  const confirm = async (force = false) => {
    setBusy(true);
    try {
      await saveProgress();
      if (!force && !(await confirmDialog('Chốt kiểm kê?', 'Tồn kho sẽ được điều chỉnh theo số đếm thực tế. Mặt hàng chưa nhập số đếm sẽ được giữ nguyên.', 'Chốt'))) return;
      const r = await api.post<any>(`/inventory/counts/${id}/confirm${force ? '?force=1' : ''}`);
      toast(`Đã chốt kiểm kê ${r.countNo}`);
      void qc.invalidateQueries({ queryKey: ['counts'] });
      void qc.invalidateQueries({ queryKey: ['count', id] });
      void qc.invalidateQueries({ queryKey: ['balances'] });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'MOVED_DURING_COUNT') {
        setBusy(false);
        const names = (e.details?.products ?? []).join(', ');
        if (await confirmDialog('Có phát sinh trong lúc đếm', `${e.message} (${names}). Vẫn chốt theo số đếm hiện tại?`, 'Vẫn chốt', true)) return confirm(true);
        return;
      }
      toast(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      size="xl"
      onClose={() => {
        void saveProgress().catch(() => undefined);
        onClose();
      }}
      title={c.data?.countNo ? `Kiểm kê ${c.data.countNo}` : 'Phiếu kiểm kê'}
      footer={
        open && (
          <>
            <Button
              variant="ghost"
              onClick={async () => {
                if (!(await confirmDialog('Hủy phiếu kiểm kê?', 'Số đã đếm sẽ bị bỏ.', 'Hủy phiếu', true))) return;
                await api.post(`/inventory/counts/${id}/cancel`);
                void qc.invalidateQueries({ queryKey: ['counts'] });
                onClose();
              }}
            >
              Hủy phiếu
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                void saveProgress()
                  .then(() => toast('Đã lưu tiến độ'))
                  .catch((e) => toast(errMsg(e), 'error'))
              }
            >
              Lưu tiến độ
            </Button>
            <Button loading={busy} onClick={() => void confirm()}>
              Chốt kiểm kê
            </Button>
          </>
        )
      }
    >
      {c.data && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Input
              ref={scanRef}
              className="w-80"
              placeholder={open ? 'Quét mã để +1, hoặc gõ để lọc…' : 'Lọc…'}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && open && filter.trim()) onScan(filter.trim());
              }}
            />
            <Checkbox checked={onlyUncounted} onChange={setOnlyUncounted} label="Chỉ hàng chưa đếm" />
          </div>
          <div className="max-h-[55vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white text-left text-xs text-slate-500">
                <tr>
                  <th className="py-1">Sản phẩm</th>
                  <th className="text-right">Tồn hệ thống</th>
                  <th className="w-36 text-right">Thực tế</th>
                  <th className="w-28 text-right">Chênh lệch</th>
                </tr>
              </thead>
              <tbody>
                {items.map((i: any) => {
                  const v = counted[i.variantId];
                  const diff = c.data.status === 'confirmed' ? i.diffQtyMilli : v === null || v === undefined ? null : v - i.currentQtyMilli;
                  return (
                    <tr key={i.variantId} className="border-t border-slate-100">
                      <td className="py-1.5">
                        {i.name} <span className="text-xs text-slate-400">{i.sku}</span>
                        {i.movedSinceStart && open && (
                          <span className="ml-2">
                            <Badge color="amber">Có phát sinh khi đếm</Badge>
                          </span>
                        )}
                      </td>
                      <td className="text-right tabular">
                        {qty(i.currentQtyMilli)} {i.unitName}
                      </td>
                      <td className="pl-2">{open ? <QtyInput value={v ?? null} allowDecimal={i.allowDecimal} onChange={(q) => setQty(i.variantId, q)} className="h-8" /> : <div className="text-right tabular">{qty(i.countedQtyMilli)}</div>}</td>
                      <td className={`text-right font-semibold tabular ${diff ? (diff > 0 ? 'text-emerald-600' : 'text-red-600') : ''}`}>{diff === null ? '' : (diff > 0 ? '+' : '') + qty(diff)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  );
}
