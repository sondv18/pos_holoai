// SPDX-License-Identifier: GPL-3.0-or-later
import { useEffect, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Boxes,
  ClipboardCheck,
  Clock,
  DatabaseBackup,
  FileMinus,
  Home,
  Info,
  LogOut,
  Package,
  PackagePlus,
  Receipt,
  Settings as SettingsIcon,
  ShoppingCart,
  Tag,
  Truck,
  UserCog,
  Users,
  AlertTriangle,
} from 'lucide-react';
import type { Permission } from '@pos/shared';
import { api } from '../lib/api.ts';
import { useApp } from '../lib/store.ts';
import { ROLE_LABEL } from '../lib/format.ts';
import { cx } from './ui.tsx';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  perm?: Permission;
}
const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: 'Bán hàng',
    items: [
      { to: '/pos', label: 'Bán hàng', icon: <ShoppingCart size={18} />, perm: 'sales.create' },
      { to: '/', label: 'Tổng quan', icon: <Home size={18} /> },
      { to: '/shifts', label: 'Ca làm việc', icon: <Clock size={18} /> },
      { to: '/sales', label: 'Đơn đã bán', icon: <Receipt size={18} /> },
      { to: '/customers', label: 'Khách hàng & công nợ', icon: <Users size={18} />, perm: 'customers.read' },
    ],
  },
  {
    group: 'Hàng hóa & kho',
    items: [
      { to: '/products', label: 'Sản phẩm', icon: <Package size={18} />, perm: 'products.read' },
      { to: '/labels', label: 'In tem mã vạch', icon: <Tag size={18} />, perm: 'labels.print' },
      { to: '/inventory', label: 'Tồn kho', icon: <Boxes size={18} />, perm: 'inventory.read' },
      { to: '/receipts', label: 'Nhập hàng', icon: <PackagePlus size={18} />, perm: 'inventory.read' },
      { to: '/counts', label: 'Kiểm kê', icon: <ClipboardCheck size={18} />, perm: 'inventory.read' },
      { to: '/adjustments', label: 'Xuất hủy / điều chỉnh', icon: <FileMinus size={18} />, perm: 'inventory.read' },
      { to: '/suppliers', label: 'Nhà cung cấp', icon: <Truck size={18} />, perm: 'inventory.read' },
    ],
  },
  {
    group: 'Quản trị',
    items: [
      { to: '/reports', label: 'Báo cáo', icon: <BarChart3 size={18} />, perm: 'reports.view' },
      { to: '/users', label: 'Người dùng', icon: <UserCog size={18} />, perm: 'users.manage' },
      { to: '/settings', label: 'Cài đặt', icon: <SettingsIcon size={18} /> },
      { to: '/backup', label: 'Sao lưu & khôi phục', icon: <DatabaseBackup size={18} />, perm: 'backup.create' },
      { to: '/about', label: 'Giới thiệu', icon: <Info size={18} /> },
    ],
  },
];

export function Layout({ children }: { children: ReactNode }) {
  const me = useApp((s) => s.me)!;
  const can = useApp((s) => s.can);
  const nav = useNavigate();
  const loc = useLocation();
  const health = useQuery({ queryKey: ['health'], queryFn: () => api.get('/health/ready'), refetchInterval: 60_000 });
  const shift = useQuery({ queryKey: ['shift-current'], queryFn: () => api.get('/shifts/current'), refetchInterval: 60_000 });
  const pos = loc.pathname === '/pos';
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        if (can('sales.create')) nav('/pos');
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [can, nav]);

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      location.href = '/';
    }
  };

  return (
    <div className="flex h-full">
      <aside className={cx('no-print flex shrink-0 flex-col bg-slate-900 text-slate-200', pos ? 'w-16' : 'w-60')}>
        <div className="flex h-14 items-center gap-2 px-4 font-bold text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600">H</span>
          {!pos && <span>POS HoloAI</span>}
        </div>
        <nav className="flex-1 overflow-y-auto px-2 pb-4">
          {NAV.map((g) => {
            const items = g.items.filter((i) => !i.perm || can(i.perm));
            if (!items.length) return null;
            return (
              <div key={g.group} className="mt-3">
                {!pos && <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{g.group}</div>}
                {items.map((i) => (
                  <NavLink
                    key={i.to}
                    to={i.to}
                    end={i.to === '/'}
                    title={i.label}
                    className={({ isActive }) => cx('flex items-center gap-3 rounded-md px-3 py-2 text-sm', isActive ? 'bg-brand-600 text-white' : 'hover:bg-slate-800')}
                  >
                    {i.icon}
                    {!pos && i.label}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>
        <div className="border-t border-slate-800 p-3 text-xs">
          {!pos && (
            <div className="mb-2">
              <div className="font-semibold text-white">{me.user.fullName}</div>
              <div className="text-slate-400">{ROLE_LABEL[me.user.role]}</div>
            </div>
          )}
          <button onClick={logout} className="flex items-center gap-2 rounded px-2 py-1 text-slate-300 hover:bg-slate-800" title="Đăng xuất">
            <LogOut size={16} />
            {!pos && 'Đăng xuất'}
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        {health.data?.clockWarning && (
          <div className="no-print flex items-center gap-2 bg-amber-500 px-4 py-2 text-sm font-semibold text-white">
            <AlertTriangle size={16} /> {health.data.clockWarning}
          </div>
        )}
        {!pos && (
          <header className="no-print flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
            <div className="font-semibold">{me.store.name}</div>
            <div className="flex items-center gap-3 text-sm">
              {shift.data ? (
                <span className="rounded bg-emerald-100 px-2 py-1 font-semibold text-emerald-700">Ca đang mở · {shift.data.cashierName}</span>
              ) : (
                <button className="rounded bg-amber-100 px-2 py-1 font-semibold text-amber-800" onClick={() => nav('/shifts')}>
                  Chưa mở ca
                </button>
              )}
              {can('sales.create') && (
                <button className="rounded-md bg-brand-600 px-3 py-1.5 font-semibold text-white hover:bg-brand-700" onClick={() => nav('/pos')}>
                  Bán hàng (F1)
                </button>
              )}
            </div>
          </header>
        )}
        <main className={cx('min-h-0 flex-1 overflow-y-auto', !pos && 'p-6')}>{children}</main>
      </div>
    </div>
  );
}
