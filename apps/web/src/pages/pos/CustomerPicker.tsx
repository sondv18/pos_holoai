// SPDX-License-Identifier: GPL-3.0-or-later
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { api, errMsg } from '../../lib/api.ts';
import { money } from '../../lib/format.ts';
import { useApp } from '../../lib/store.ts';
import { Alert, Button, Field, Input, Modal, Select } from '../../components/ui.tsx';

export interface CustomerLite {
  id: string;
  code: string;
  name: string;
  phone: string | null;
  groupName: string | null;
  priceLevel: string;
  debtBalanceMinor: number;
  creditLimitMinor: number | null;
}

export function CustomerPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (c: CustomerLite | null) => void }) {
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [sel, setSel] = useState(0);
  const can = useApp((s) => s.can);
  const list = useQuery({
    queryKey: ['customers-pick', q],
    queryFn: () => api.get<{ items: CustomerLite[] }>(`/customers?limit=20&q=${encodeURIComponent(q)}`),
    enabled: open && !creating,
  });
  useEffect(() => {
    if (open) {
      setQ('');
      setCreating(false);
      setSel(0);
    }
  }, [open]);
  const items = list.data?.items ?? [];

  if (creating) return <QuickCustomer open={open} initial={q} onClose={() => setCreating(false)} onCreated={(c) => onPick(c)} />;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Chọn khách hàng (F4)"
      footer={
        <>
          <Button variant="ghost" onClick={() => onPick(null)}>
            Khách lẻ
          </Button>
          {can('customers.write') && (
            <Button variant="outline" onClick={() => setCreating(true)}>
              <UserPlus size={16} /> Khách mới
            </Button>
          )}
        </>
      }
    >
      <Input
        autoFocus
        placeholder="Tên, số điện thoại hoặc mã khách…"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setSel(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') setSel((s) => Math.min(s + 1, items.length - 1));
          if (e.key === 'ArrowUp') setSel((s) => Math.max(s - 1, 0));
          if (e.key === 'Enter' && items[sel]) onPick(items[sel]!);
        }}
      />
      <div className="mt-3 divide-y divide-slate-100">
        {items.map((c, i) => (
          <button key={c.id} className={`flex w-full items-center justify-between px-2 py-2 text-left text-sm ${i === sel ? 'bg-brand-50' : 'hover:bg-slate-50'}`} onClick={() => onPick(c)}>
            <span>
              <b>{c.name}</b> <span className="text-slate-500">{c.phone ?? ''}</span>
              <span className="ml-2 text-xs text-slate-400">
                {c.code} · {c.groupName}
              </span>
            </span>
            {c.debtBalanceMinor > 0 && <span className="text-xs font-semibold text-red-600">Nợ {money(c.debtBalanceMinor)}</span>}
          </button>
        ))}
        {items.length === 0 && <div className="py-6 text-center text-sm text-slate-400">Không tìm thấy khách hàng</div>}
      </div>
    </Modal>
  );
}

function QuickCustomer({ open, initial, onClose, onCreated }: { open: boolean; initial: string; onClose: () => void; onCreated: (c: CustomerLite) => void }) {
  const isPhone = /^[\d\s+.]+$/.test(initial);
  const [name, setName] = useState(isPhone ? '' : initial);
  const [phone, setPhone] = useState(isPhone ? initial : '');
  const [groupId, setGroupId] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const groups = useQuery({ queryKey: ['customer-groups'], queryFn: () => api.get<{ id: string; name: string }[]>('/customer-groups') });
  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      const c = await api.post<CustomerLite>('/customers', { name, phone: phone || null, groupId: groupId || null, active: true });
      onCreated(c);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Thêm khách hàng"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Quay lại
          </Button>
          <Button onClick={save} loading={busy} disabled={!name.trim()}>
            Lưu & chọn
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Tên khách *">
          <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Số điện thoại">
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
        <Field label="Nhóm giá">
          <Select value={groupId} onChange={(e) => setGroupId(e.target.value)}>
            <option value="">Mặc định (khách lẻ)</option>
            {groups.data?.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
        </Field>
        {err && <Alert kind="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
