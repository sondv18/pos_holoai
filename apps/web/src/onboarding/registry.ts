// SPDX-License-Identifier: GPL-3.0-or-later
// Danh sách tour + lọc theo vai trò/quyền/màn. Hàm thuần, không phụ thuộc giao diện.
import type { ChecklistItemDef, ChecklistRow, Facts, OnbState, TourDef, TourStep, Viewer } from './types.ts';

/** Người dùng có được xem tour này không (vai trò + đủ quyền, giống cách lọc menu). */
export function canView(tour: TourDef, v: Viewer | null | undefined): boolean {
  if (!v) return false;
  if (tour.roles?.length && !tour.roles.includes(v.role)) return false;
  if (tour.perms?.length && !tour.perms.every((p) => v.permissions.includes(p))) return false;
  return true;
}

export function visibleTours(tours: readonly TourDef[], v: Viewer | null | undefined): TourDef[] {
  return tours.filter((t) => canView(t, v));
}

/** Màn khớp mẫu: '/' chỉ khớp đúng '/', còn lại khớp tiền tố theo từng đoạn ('/sales' không khớp '/sales-x'). */
export function routeMatches(pattern: string, path: string): boolean {
  if (pattern === '/') return path === '/' || path === '';
  return path === pattern || path.startsWith(pattern.endsWith('/') ? pattern : pattern + '/');
}

/** Các tour của màn hiện tại (nút ❓). Tour "Có gì mới" và tour ẩn không tính. */
export function toursForRoute(tours: readonly TourDef[], path: string, v: Viewer | null | undefined): TourDef[] {
  return visibleTours(tours, v).filter((t) => !t.hidden && !t.whatsNewVersion && t.routes?.some((r) => routeMatches(r, path)));
}

/** Tour tự hiện lần đầu (chưa xem) cho vai trò hiện tại. */
export function autoStartTour(tours: readonly TourDef[], v: Viewer | null | undefined, state: OnbState): TourDef | null {
  if (!v || !state.enabled) return null;
  return visibleTours(tours, v).find((t) => t.autoStartRoles?.includes(v.role) && !state.seen[t.id]) ?? null;
}

export function tourStatus(tour: TourDef, state: OnbState): 'new' | 'seen' | 'updated' {
  const s = state.seen[tour.id];
  if (!s) return 'new';
  return s.v < (tour.version ?? 1) ? 'updated' : 'seen';
}

/**
 * Checklist người mới: mỗi việc "xong" khi dữ kiện từ dữ liệu thật là true; việc không suy ra được từ dữ liệu
 * thì xong khi đã xem tour của việc đó (hoặc đã quan sát sự kiện điều hướng tương ứng).
 */
export function computeChecklist(items: readonly ChecklistItemDef[], facts: Facts, state: OnbState): ChecklistRow[] {
  return items.map((it) => {
    if (it.fact && facts[it.fact] === true) return { id: it.id, title: it.title, tourId: it.tourId, done: true, source: 'data' };
    if (it.events?.some((e) => !!state.events[e])) return { id: it.id, title: it.title, tourId: it.tourId, done: true, source: 'event' };
    if (!it.fact && state.seen[it.tourId]) return { id: it.id, title: it.title, tourId: it.tourId, done: true, source: 'tour' };
    return { id: it.id, title: it.title, tourId: it.tourId, done: false, source: 'none' };
  });
}

export function checklistProgress(rows: readonly ChecklistRow[]): { done: number; total: number; complete: boolean } {
  const done = rows.filter((r) => r.done).length;
  return { done, total: rows.length, complete: rows.length > 0 && done === rows.length };
}

/** Các bước của tour trên thiết bị hiện tại (bỏ bước chỉ có ở bố cục khác). */
export function stepsForDevice(tour: TourDef, desktop: boolean): TourStep[] {
  return tour.steps.filter((s) => !s.device || s.device === (desktop ? 'desktop' : 'mobile'));
}
