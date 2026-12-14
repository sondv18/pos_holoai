// SPDX-License-Identifier: GPL-3.0-or-later
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { HandCoins, Plus, Printer } from 'lucide-react';
import { api, errMsg, newIdemKey } from '../lib/api.ts';
import { dt, money } from '../lib/format.ts';
import { printUrl } from '../lib/print.ts';
import { toast, useApp } from '../lib/store.ts';
import { SaleDetail } from './Sales.tsx';
import { Alert, Badge, Button, Checkbox, Field, Input, Modal, MoneyInput, PageHeader, Pager, Select, Table, Tabs, Textarea } from '../components/ui.tsx';

export default function Customers() {
  const can = useApp((s) => s.can);
  const [q, setQ] = useState('');
  const [onlyDebt, setOnlyDebt] = useState(false);
  const [offset, setOffset] = useState(0);
  const [edit, setEdit] = useState<any | 'new' | null>(null);
  const [view, setView] = useState<string | null>(null);
  const list = useQuery({
    queryKey: ['customers', q, onlyDebt, offset],
    queryFn: () => api.get<{ items: any[]; total: number }>(`/customers?q=${encodeURIComponent(q)}&onlyDebt=${onlyDebt ? 1 : 0}&limit=50&offset=${offset}`),
  });
  return (
    <div>
      <PageHeader
        title="Khách hàng & công nợ"
        actions={
          can('customers.write') && (
            <Button onClick={() => setEdit('new')}>
              <Plus size={16} /> Thêm khách
            </Button>
          )
        }
      />
      <div className="mb-3 flex items-center gap-3">
        <Input
          className="w-72"
          placeholder="Tên, SĐT, mã khách…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOffset(0);
          }}
        />
        <Checkbox checked={onlyDebt} onChange={setOnlyDebt} label="Chỉ khách đang nợ" />
      </div>
      <Table
        rows={list.data?.items ?? []}
        rowKey={(r) => r.id}
        onRow={(r) => setView(r.id)}
        columns={[
          { key: 'c', header: 'Mã', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
          { key: 'n', header: 'Tên khách', render: (r) => <span className="font-medium">{r.name}</span> },
          { key: 'p', header: 'SĐT', render: (r) => r.phone ?? '' },
          { key: 'g', header: 'Nhóm', render: (r) => (r.priceLevel === 'wholesale' ? <Badge color="blue">{r.groupName}</Badge> : r.groupName) },
          { key: 'l', header: 'Hạn mức nợ', align: 'right', render: (r) => (r.creditLimitMinor === null ? 'Không giới hạn' : money(r.creditLimitMinor)) },
          { key: 'd', header: 'Đang nợ', align: 'right', render: (r) => <span className={r.debtBalanceMinor > 0 ? 'font-bold text-red-600' : ''}>{money(r.debtBalanceMinor)}</span> },
        ]}
      />
      <Pager total={list.data?.total ?? 0} limit={50} offset={offset} onChange={setOffset} />
      {edit && <CustomerForm customer={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
      {view && (
        <CustomerDetail
          id={view}
          onClose={() => setView(null)}
          onEdit={(c) => {
            setView(null);
            setEdit(c);
          }}
        />
      )}
    </div>
  );
}

function CustomerForm({ customer, onClose }: { customer: any | null; onClose: () => void }) {
  const qc = useQueryClient();
  const can = useApp((s) => s.can);
  const groups = useQuery({ queryKey: ['customer-groups'], queryFn: () => api.get<any[]>('/customer-groups') });
  const [f, setF] = useState({
    name: customer?.name ?? '',
    phone: customer?.phone ?? '',
    groupId: customer?.groupId ?? '',
    address: customer?.address ?? '',
    taxCode: customer?.taxCode ?? '',
    note: customer?.note ?? '',
    active: customer?.active ?? true,
  });
  const [limited, setLimited] = useState(customer ? customer.creditLimitMinor !== null : false);
  const [limit, setLimit] = useState<number | null>(customer?.creditLimitMinor ?? 0);
  const [opening, setOpening] = useState<number | null>(0);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const canLimit = can('debt.override_limit');
  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      const body: any = { ...f, phone: f.phone || null, groupId: f.groupId || null, address: f.address || null, taxCode: f.taxCode || null, note: f.note || null };
      if (canLimit) body.creditLimitMinor = limited ? (limit ?? 0) : null;
      else if (customer) body.creditLimitMinor = customer.creditLimitMinor;
      if (!customer && opening && canLimit) body.openingDebtMinor = opening;
      if (customer) await api.put(`/customers/${customer.id}`, body);
      else await api.post('/customers', body);
      toast('Đã lưu khách hàng');
      void qc.invalidateQueries({ queryKey: ['customers'] });
      void qc.invalidateQueries({ queryKey: ['customer'] });
      onClose();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal
      open
      onClose={onClose}
      title={customer ? `Sửa khách: ${customer.name}` : 'Thêm khách hàng'}
      footer={
        <Button onClick={() => void save()} loading={busy} disabled={!f.name.trim()}>
          Lưu
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tên khách *" className="sm:col-span-2">
          <Input autoFocus value={f.name} onChange={set('name')} />
        </Field>
        <Field label="Số điện thoại">
          <Input value={f.phone} onChange={set('phone')} />
        </Field>
        <Field label="Nhóm giá">
          <Select value={f.groupId} onChange={set('groupId')}>
            <option value="">Mặc định</option>
            {groups.data?.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Địa chỉ" className="sm:col-span-2">
          <Input value={f.address} onChange={set('address')} />
        </Field>
        <Field label="Mã số thuế">
          <Input value={f.taxCode} onChange={set('taxCode')} />
        </Field>
        <div className="pt-6">{customer && <Checkbox checked={f.active} onChange={(v) => setF({ ...f, active: v })} label="Đang giao dịch" />}</div>
        <div className="sm:col-span-2">
          <Checkbox checked={limited} disabled={!canLimit} onChange={setLimited} label="Giới hạn hạn mức nợ" />
          {limited && <MoneyInput value={limit} onChange={setLimit} disabled={!canLimit} className="mt-2" />}
          {!canLimit && <div className="mt-1 text-xs text-slate-500">Chỉ quản lý được đặt hạn mức nợ.</div>}
        </div>
        {!customer && canLimit && (
          <Field label="Nợ đầu kỳ (nếu khách đang nợ từ trước)" className="sm:col-span-2">
            <MoneyInput value={opening} onChange={setOpening} />
          </Field>
        )}
        <Field label="Ghi chú" className="sm:col-span-2">
          <Textarea rows={2} value={f.note} onChange={set('note')} />
        </Field>
        {err && (
          <div className="sm:col-span-2">
            <Alert kind="error">{err}</Alert>
          </div>
        )}
      </div>
    </Modal>
  );
}

const LEDGER_TYPE: Record<string, string> = { sale_debt: 'Bán ghi nợ', debt_payment: 'Thu nợ', void_reversal: 'Hủy đơn', opening: 'Nợ đầu kỳ', adjustment: 'Điều chỉnh' };

function CustomerDetail({ id, onClose, onEdit }: { id: string; onClose: () => void; onEdit: (c: any) => void }) {
  const can = useApp((s) => s.can);
  const [tab, setTab] = useState<'ledger' | 'sales'>('ledger');
  const [paying, setPaying] = useState(false);
  const [sale, setSale] = useState<string | null>(null);
  const c = useQuery({ queryKey: ['customer', id], queryFn: () => api.get<any>(`/customers/${id}`) });
  const ledger = useQuery({ queryKey: ['customer-ledger', id], queryFn: () => api.get<any[]>(`/customers/${id}/ledger`) });
  const sales = useQuery({ queryKey: ['customer-sales', id], queryFn: () => api.get<any[]>(`/customers/${id}/sales`), enabled: tab === 'sales' });
  const d = c.data;
  return (
    <Modal
      open
      size="xl"
      onClose={onClose}
      title={d ? `${d.name} (${d.code})` : 'Khách hàng'}
      footer={
        d && (
          <>
            {can('customers.write') && (
              <Button variant="outline" onClick={() => onEdit(d)}>
                Sửa thông tin
              </Button>
            )}
            {can('debt.collect') && d.debtBalanceMinor > 0 && (
              <Button onClick={() => setPaying(true)}>
                <HandCoins size={16} /> Thu nợ
              </Button>
            )}
          </>
        )
      }
    >
      {d && (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-red-50 p-3">
              <div className="text-xs text-slate-500">Đang nợ</div>
              <div className="text-2xl font-bold text-red-600 tabular">{money(d.debtBalanceMinor)}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-xs text-slate-500">Hạn mức</div>
              <div className="text-xl font-semibold tabular">{d.creditLimitMinor === null ? 'Không giới hạn' : money(d.creditLimitMinor)}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              <div>{d.phone ?? 'Chưa có SĐT'}</div>
              <div className="text-slate-500">{d.address ?? ''}</div>
              <div className="text-slate-500">{d.groupName}</div>
            </div>
          </div>
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: 'ledger', label: 'Sổ công nợ' },
              { value: 'sales', label: 'Lịch sử mua hàng' },
            ]}
          />
          {tab === 'ledger' ? (
            <Table
              rows={ledger.data ?? []}
              rowKey={(r) => r.id}
              columns={[
                { key: 't', header: 'Thời gian', render: (r) => dt(r.createdAt) },
                { key: 'k', header: 'Loại', render: (r) => LEDGER_TYPE[r.type] ?? r.type },
                { key: 'd', header: 'Chứng từ', render: (r) => <span className="font-mono text-xs">{r.docNo}</span> },
                { key: 'a', header: 'Phát sinh', align: 'right', render: (r) => <span className={r.amountMinor > 0 ? 'text-red-600' : 'text-emerald-600'}>{(r.amountMinor > 0 ? '+' : '') + money(r.amountMinor)}</span> },
                { key: 'b', header: 'Dư nợ', align: 'right', render: (r) => <b>{money(r.balanceMinor)}</b> },
                { key: 'n', header: 'Ghi chú', render: (r) => <span className="text-xs">{r.note ?? ''}</span> },
                {
                  key: 'p',
                  header: '',
                  render: (r) =>
                    r.sourceType === 'debt_payment' ? (
                      <button className="text-slate-500 hover:text-brand-700" title="In phiếu thu" onClick={() => void printUrl(`/print/debt/${r.sourceId}`)}>
                        <Printer size={14} />
                      </button>
                    ) : null,
                },
              ]}
            />
          ) : (
            <Table
              rows={sales.data ?? []}
              rowKey={(r) => r.id}
              onRow={(r) => setSale(r.id)}
              columns={[
                { key: 'n', header: 'Số phiếu', render: (r) => <span className="font-mono">{r.invoiceNo}</span> },
                { key: 't', header: 'Thời gian', render: (r) => dt(r.soldAt) },
                { key: 'v', header: 'Tổng', align: 'right', render: (r) => money(r.totalMinor) },
                { key: 'd', header: 'Ghi nợ', align: 'right', render: (r) => (r.debtMinor ? money(r.debtMinor) : '') },
                { key: 's', header: '', render: (r) => (r.status === 'voided' ? <Badge color="red">Đã hủy</Badge> : null) },
              ]}
            />
          )}
        </>
      )}
      {paying && d && <DebtPayment customer={d} onClose={() => setPaying(false)} />}
      {sale && <SaleDetail id={sale} onClose={() => setSale(null)} />}
    </Modal>
  );
}

function DebtPayment({ customer, onClose }: { customer: any; onClose: () => void }) {
  const qc = useQueryClient();
  const [amount, setAmount] = useState<number | null>(customer.debtBalanceMinor);
  const [method, setMethod] = useState<'cash' | 'bank_transfer'>('cash');
  const [note, setNote] = useState('');
  const [print, setPrint] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [key] = useState(newIdemKey());
  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await api.post<any>(`/customers/${customer.id}/debt-payments`, { amountMinor: amount, method, note: note || null }, { headers: { 'Idempotency-Key': key } });
      toast(`Đã thu ${money(amount)} · còn nợ ${money(r.balanceMinor)}`);
      for (const k of ['customer', 'customer-ledger', 'customers', 'shift-current']) void qc.invalidateQueries({ queryKey: [k] });
      if (print) void printUrl(`/print/debt/${r.id}`);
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
      size="sm"
      onClose={onClose}
      title={`Thu nợ: ${customer.name}`}
      footer={
        <Button onClick={() => void submit()} loading={busy} disabled={!amount || amount > customer.debtBalanceMinor}>
          Xác nhận thu
        </Button>
      }
    >
      <div className="space-y-3">
        <div className="text-sm">
          Đang nợ: <b className="text-red-600">{money(customer.debtBalanceMinor)}</b>
        </div>
        <Field label="Số tiền thu">
          <MoneyInput autoFocus value={amount} onChange={setAmount} className="h-12 text-xl" />
        </Field>
        <Field label="Hình thức">
          <Select value={method} onChange={(e) => setMethod(e.target.value as any)}>
            <option value="cash">Tiền mặt</option>
            <option value="bank_transfer">Chuyển khoản</option>
          </Select>
        </Field>
        <Field label="Ghi chú">
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <Checkbox checked={print} onChange={setPrint} label="In phiếu thu" />
        <div className="text-xs text-slate-500">Cần có ca đang mở. Tiền mặt thu nợ được cộng vào két của ca.</div>
        {err && <Alert kind="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
