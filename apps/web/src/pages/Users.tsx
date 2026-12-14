// SPDX-License-Identifier: GPL-3.0-or-later
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api, errMsg } from '../lib/api.ts';
import { dt, ROLE_LABEL } from '../lib/format.ts';
import { toast } from '../lib/store.ts';
import { Alert, Badge, Button, Card, Checkbox, Field, Input, Modal, PageHeader, Select, Table } from '../components/ui.tsx';

export default function Users() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['users'], queryFn: () => api.get<any[]>('/admin/users') });
  const [edit, setEdit] = useState<any | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      const body: any = { username: edit.username, fullName: edit.fullName, role: edit.role, active: edit.active };
      if (edit.password) body.password = edit.password;
      if (edit.pin) body.pin = edit.pin;
      if (edit.clearPin) body.pin = null;
      if (edit.id) await api.put(`/admin/users/${edit.id}`, body);
      else await api.post('/admin/users', body);
      toast('Đã lưu người dùng');
      void qc.invalidateQueries({ queryKey: ['users'] });
      setEdit(null);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <PageHeader
        title="Người dùng"
        actions={
          <Button onClick={() => setEdit({ username: '', fullName: '', role: 'cashier', active: true, password: '', pin: '' })}>
            <Plus size={16} /> Thêm người dùng
          </Button>
        }
      />
      <Table
        rows={list.data ?? []}
        rowKey={(r) => r.id}
        onRow={(r) => setEdit({ ...r, password: '', pin: '' })}
        columns={[
          { key: 'u', header: 'Tên đăng nhập', render: (r) => <span className="font-mono">{r.username}</span> },
          { key: 'n', header: 'Họ tên', render: (r) => r.fullName },
          { key: 'r', header: 'Vai trò', render: (r) => <Badge color={r.role === 'admin' ? 'blue' : r.role === 'manager' ? 'amber' : 'slate'}>{ROLE_LABEL[r.role]}</Badge> },
          { key: 'p', header: 'PIN duyệt', render: (r) => (r.hasPin ? 'Đã đặt' : '—') },
          { key: 'l', header: 'Đăng nhập gần nhất', render: (r) => dt(r.lastLoginAt) },
          { key: 'a', header: '', render: (r) => (!r.active ? <Badge color="red">Đã khóa</Badge> : null) },
        ]}
      />
      <ChangePassword />
      {edit && (
        <Modal
          open
          onClose={() => setEdit(null)}
          title={edit.id ? `Sửa: ${edit.fullName}` : 'Thêm người dùng'}
          footer={
            <Button onClick={() => void save()} loading={busy}>
              Lưu
            </Button>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tên đăng nhập">
              <Input value={edit.username} onChange={(e) => setEdit({ ...edit, username: e.target.value })} disabled={!!edit.id} />
            </Field>
            <Field label="Họ tên">
              <Input value={edit.fullName} onChange={(e) => setEdit({ ...edit, fullName: e.target.value })} />
            </Field>
            <Field label="Vai trò">
              <Select value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>
                <option value="cashier">Thu ngân</option>
                <option value="manager">Quản lý</option>
                <option value="admin">Chủ cửa hàng</option>
              </Select>
            </Field>
            <div className="pt-6">
              <Checkbox checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} label="Đang hoạt động" />
            </div>
            <Field label={edit.id ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu (tối thiểu 8 ký tự)'}>
              <Input type="password" autoComplete="new-password" value={edit.password} onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
            </Field>
            <Field label="PIN duyệt 4–6 số (quản lý/chủ)" hint={edit.hasPin ? 'Đã có PIN. Nhập để đổi.' : 'Dùng để duyệt giảm giá, hủy đơn, vượt hạn mức nợ.'}>
              <Input type="password" inputMode="numeric" maxLength={6} value={edit.pin} onChange={(e) => setEdit({ ...edit, pin: e.target.value.replace(/\D/g, '') })} />
            </Field>
            {edit.hasPin && (
              <div className="sm:col-span-2">
                <Checkbox checked={!!edit.clearPin} onChange={(v) => setEdit({ ...edit, clearPin: v })} label="Xóa PIN" />
              </div>
            )}
            <div className="text-xs text-slate-500 sm:col-span-2">
              <b>Thu ngân</b>: bán hàng, thu nợ, mở/kết ca của mình. <b>Quản lý</b>: thêm quản lý hàng hóa, kho, báo cáo, duyệt PIN. <b>Chủ cửa hàng</b>: toàn quyền, gồm người dùng, cài đặt, khôi phục dữ liệu.
            </div>
            {err && (
              <div className="sm:col-span-2">
                <Alert kind="error">{err}</Alert>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

export function ChangePassword() {
  const [oldPassword, setOld] = useState('');
  const [newPassword, setNew] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      await api.post('/auth/change-password', { oldPassword, newPassword });
      toast('Đã đổi mật khẩu');
      setOld('');
      setNew('');
    } catch (e) {
      toast(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="Đổi mật khẩu của tôi">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Mật khẩu hiện tại" className="w-64">
          <Input type="password" value={oldPassword} onChange={(e) => setOld(e.target.value)} />
        </Field>
        <Field label="Mật khẩu mới (≥ 8 ký tự)" className="w-64">
          <Input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNew(e.target.value)} />
        </Field>
        <Button onClick={() => void submit()} loading={busy} disabled={!oldPassword || newPassword.length < 8}>
          Đổi mật khẩu
        </Button>
      </div>
    </Card>
  );
}
