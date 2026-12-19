// SPDX-License-Identifier: GPL-3.0-or-later
// Giao diện của module: nút ❓, checklist người mới, thẻ bật/tắt trong Cài đặt, trang Hướng dẫn.
// Dùng bộ thành phần chung của khuôn HOLO (components/ui.tsx) để cùng màu chủ đạo / chế độ tối.
import { Check, ChevronDown, ChevronUp, CircleHelp, Play, RotateCcw, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Alert, Badge, Button, Card, PageHeader, Switch, cx } from '../components/ui.tsx';
import { toast } from '../lib/store.ts';
import { APP_NAME, BUILD_DISABLED, currentLang, GUIDE_ROUTE, QUICK_GUIDE_TEXT } from './adapter.ts';
import { safe } from './Boundary.tsx';
import { useOnboarding } from './context.ts';
import { ot } from './i18n.ts';
import { checklistProgress, tourStatus } from './registry.ts';

/** Nút ❓: chạy tour của màn hiện tại; màn chưa có tour thì mở trang Hướng dẫn. */
function HelpButtonInner({ floating, className }: { floating?: boolean; className?: string }) {
  const o = useOnboarding();
  const nav = useNavigate();
  if (!o.available || !o.enabled) return null;
  const tour = o.routeTours[0];
  const label = tour ? `${ot('Hướng dẫn màn này')}: ${ot(tour.title)}` : ot('Tất cả hướng dẫn');
  const onClick = () => {
    if (o.running) return; // đang chạy tour (bước chỉ vào chính nút này)
    if (!tour) return nav(GUIDE_ROUTE);
    if (!o.start(tour.id)) toast(ot('Không mở được hướng dẫn trên màn này.'), 'info');
  };
  return (
    <button
      type="button"
      data-tour="onb-help"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cx(
        'no-print flex items-center justify-center rounded-full font-semibold',
        floating
          ? 'holo-help-fab fixed z-30 h-10 w-10 border border-slate-200 bg-white text-brand-700 shadow-lg hover:bg-brand-50'
          : 'h-8 w-8 text-slate-200 hover:bg-slate-700 hover:text-white',
        className,
      )}
    >
      <CircleHelp size={floating ? 22 : 18} />
    </button>
  );
}
export const HelpButton = safe(HelpButtonInner);

/** Checklist người mới (đặt ở Tổng quan và trang Hướng dẫn). */
function ChecklistInner({ force }: { force?: boolean }) {
  const o = useOnboarding();
  const rows = o.checklist;
  if (!o.available || !o.enabled || !rows) return null;
  const { hidden, collapsed } = o.state.checklist;
  if (hidden && !force) return null;
  if (hidden && force)
    return (
      <Button variant="outline" onClick={() => o.setChecklist({ hidden: false, collapsed: false })}>
        {ot('Hiện danh sách việc cần làm')}
      </Button>
    );
  const p = checklistProgress(rows);
  return (
    <section data-tour="onb-checklist" className="mb-4 rounded-xl border border-brand-100 bg-white">
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{ot('Việc cần làm để bắt đầu')}</div>
          <div className="text-xs text-slate-500">{p.complete ? ot('Tuyệt vời! Bạn đã hoàn thành các bước bắt đầu.') : ot('Bấm một việc để được hướng dẫn từng bước.')}</div>
        </div>
        <span className="shrink-0 text-sm font-semibold text-brand-700 tabular">{ot('{done}/{total} việc', { done: p.done, total: p.total })}</span>
        <button
          type="button"
          className="rounded p-1 text-slate-500 hover:bg-slate-100"
          onClick={() => o.setChecklist({ collapsed: !collapsed })}
          aria-label={collapsed ? ot('Mở rộng') : ot('Thu gọn')}
          title={collapsed ? ot('Mở rộng') : ot('Thu gọn')}
        >
          {collapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
        </button>
        {!force && (
          <button
            type="button"
            className="rounded p-1 text-slate-500 hover:bg-slate-100"
            onClick={() => {
              o.setChecklist({ hidden: true });
              toast(ot('Đã ẩn danh sách việc cần làm. Mở lại ở trang Hướng dẫn.'), 'info');
            }}
            aria-label={ot('Ẩn')}
            title={ot('Ẩn')}
          >
            <X size={18} />
          </button>
        )}
      </div>
      <div className="mx-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${(p.done / Math.max(1, p.total)) * 100}%` }} />
      </div>
      {!collapsed && (
        <ul className="grid gap-1 p-2 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                data-checklist-item={r.id}
                onClick={() => o.start(r.tourId)}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50"
              >
                <span
                  className={cx(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border',
                    r.done ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 text-transparent',
                  )}
                >
                  <Check size={14} />
                </span>
                <span className={cx('min-w-0 flex-1', r.done && 'text-slate-500 line-through')}>{ot(r.title)}</span>
                <Play size={14} className="shrink-0 text-slate-400" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {collapsed && <div className="h-3" />}
    </section>
  );
}
export const OnboardingChecklist = safe(ChecklistInner);

/** Công tắc bật/tắt toàn bộ hướng dẫn (đặt trong màn Cài đặt). */
function SettingsCardInner() {
  const o = useOnboarding();
  if (BUILD_DISABLED) return null;
  if (!o.available) return null;
  return (
    <Card title={ot('Hướng dẫn')}>
      <div className="space-y-3">
        <Switch
          checked={o.enabled}
          onChange={o.setEnabled}
          label={ot('Bật hướng dẫn và mẹo trên màn hình')}
          hint={ot('Tắt thì không tự hiện hướng dẫn, ẩn nút ❓ và danh sách việc cần làm. Lưu riêng trên máy này cho tài khoản của bạn.')}
        />
        <Link to={GUIDE_ROUTE} className="inline-block text-sm font-semibold text-brand-700 underline">
          {ot('Tất cả hướng dẫn')}
        </Link>
      </div>
    </Card>
  );
}
export const OnboardingSettingsCard = safe(SettingsCardInner);

/** Trang Hướng dẫn (menu, cạnh Giới thiệu): danh sách tour + xem lại, checklist, hướng dẫn dạng chữ. */
function GuidePageInner() {
  const o = useOnboarding();
  const statusBadge = (id: string) => {
    const t = o.tours.find((x) => x.id === id)!;
    const s = tourStatus(t, o.state);
    if (s === 'seen')
      return (
        <Badge color="green">
          <Check size={12} className="mr-1" />
          {ot('Đã xem')}
        </Badge>
      );
    if (s === 'updated') return <Badge color="amber">{ot('Có cập nhật')}</Badge>;
    return <Badge color="blue">{ot('Mới')}</Badge>;
  };
  const list = o.tours.filter((t) => !t.hidden);
  const main = list.filter((t) => !t.whatsNewVersion);
  const news = list.filter((t) => t.whatsNewVersion);
  const row = (id: string) => {
    const t = o.tours.find((x) => x.id === id)!;
    const seen = !!o.state.seen[t.id];
    return (
      <li key={t.id} data-guide-tour={t.id} className="flex items-center gap-3 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 font-semibold">
            {ot(t.title)} {statusBadge(t.id)}
          </div>
          <div className="text-sm text-slate-500">{ot(t.summary)}</div>
        </div>
        <Button size="sm" variant={seen ? 'outline' : 'primary'} disabled={!o.enabled} onClick={() => o.start(t.id)}>
          {seen ? <RotateCcw size={14} /> : <Play size={14} />} {seen ? ot('Xem lại') : ot('Xem')}
        </Button>
      </li>
    );
  };
  return (
    <div className="space-y-4">
      <PageHeader title={ot('Hướng dẫn')}>{APP_NAME}</PageHeader>
      {BUILD_DISABLED && <Alert kind="info">{ot('Hướng dẫn đã bị tắt khi đóng gói phần mềm.')}</Alert>}
      {o.available && (
        <>
          <Card>
            <Switch
              checked={o.enabled}
              onChange={o.setEnabled}
              label={ot('Bật hướng dẫn và mẹo trên màn hình')}
              hint={ot('Tắt thì không tự hiện hướng dẫn, ẩn nút ❓ và danh sách việc cần làm. Lưu riêng trên máy này cho tài khoản của bạn.')}
            />
          </Card>
          {!o.enabled && <Alert kind="warn">{ot('Hướng dẫn đang tắt. Bật lại để dùng nút ❓ và danh sách việc cần làm.')}</Alert>}
          {o.enabled && <OnboardingChecklist force />}
          <Card
            title={ot('Hướng dẫn từng bước')}
            actions={
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  o.reset();
                  toast(ot('Đã bật lại hướng dẫn cho người mới.'));
                }}
              >
                <RotateCcw size={14} /> {ot('Hiện lại hướng dẫn cho người mới')}
              </Button>
            }
          >
            <p className="text-sm text-slate-500">{ot('Bấm "Xem" để được chỉ từng bước ngay trên màn hình. Chỉ liệt kê các màn tài khoản của bạn được dùng.')}</p>
            <ul className="divide-y divide-slate-100">{main.map((t) => row(t.id))}</ul>
            {news.length > 0 && (
              <>
                <div className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">{ot('Có gì mới')}</div>
                <ul className="divide-y divide-slate-100">{news.map((t) => row(t.id))}</ul>
              </>
            )}
          </Card>
        </>
      )}
      {QUICK_GUIDE_TEXT && (
        <Card title={ot('Hướng dẫn nhanh (văn bản)')}>
          {currentLang() !== 'vi' && <p className="mb-2 text-sm text-slate-500">{ot('Bản hướng dẫn dạng chữ hiện có bằng tiếng Việt.')}</p>}
          <pre className="overflow-x-auto whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-slate-700">{QUICK_GUIDE_TEXT}</pre>
        </Card>
      )}
    </div>
  );
}
export const GuidePage = safe(GuidePageInner);
export default GuidePage;
