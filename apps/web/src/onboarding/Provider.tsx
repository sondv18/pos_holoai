// SPDX-License-Identifier: GPL-3.0-or-later
// Bọc một lần quanh phần đã đăng nhập của app (App.tsx). Tự hiện tour lần đầu, What's New sau cập nhật,
// theo dõi đổi màn cho checklist, vẽ nút ❓ nổi. Lỗi trong module không ảnh hưởng app.
import 'driver.js/dist/driver.css';
import './onboarding.css';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { APP_ID, APP_VERSION, BUILD_DISABLED, INLINE_HELP_ROUTES, isQuietRoute, useAccount } from './adapter.ts';
import { OnbBoundary } from './Boundary.tsx';
import { OnbContext, type OnbApi } from './context.ts';
import { TourEngine } from './engine.ts';
import { loadFacts } from './facts.ts';
import { autoStartTour, computeChecklist, routeMatches, toursForRoute, visibleTours } from './registry.ts';
import { OnbStorage } from './storage.ts';
import { CHECKLIST, CHECKLIST_PERM, TOURS } from './tours/index.ts';
import { pendingWhatsNew } from './version.ts';
import { HelpButton } from './components.tsx';
import type { Facts, TourDef, Viewer } from './types.ts';

/** Sự kiện điều hướng dùng cho checklist (không đếm lượt bấm, chỉ ghi lần đầu). */
function routeEvent(path: string): string | null {
  if (path.startsWith('/print/sale/')) return 'print:sale';
  if (routeMatches('/reports', path)) return 'visit:/reports';
  return null;
}

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const acc = useAccount();
  if (BUILD_DISABLED || !acc) return <>{children}</>;
  // Đổi tài khoản/cửa hàng => trạng thái mới
  return (
    <Inner key={`${acc.storeId}:${acc.userId}`} storeId={acc.storeId} userId={acc.userId} viewer={acc.viewer}>
      {children}
    </Inner>
  );
}

function Inner({ storeId, userId, viewer, children }: { storeId: string; userId: string; viewer: Viewer; children: ReactNode }) {
  const nav = useNavigate();
  const loc = useLocation();
  const path = loc.pathname;
  const pathRef = useRef(path);
  pathRef.current = path;
  const navRef = useRef(nav);
  navRef.current = nav;

  const storage = useMemo(() => new OnbStorage(APP_ID, storeId, userId), [storeId, userId]);
  const state = useSyncExternalStore(
    (l) => storage.subscribe(l),
    () => storage.get(),
  );

  const engine = useMemo(
    () =>
      new TourEngine({
        navigate: (p) => navRef.current(p),
        getPath: () => pathRef.current,
        onEnd: (tour, r) => {
          if (r.shown > 0) storage.markSeen(tour.id, tour.version ?? 1, r.completed);
        },
      }),
    [storage],
  );
  const [running, setRunning] = useState<TourDef | null>(null);
  useEffect(() => engine.subscribe(() => setRunning(engine.running)), [engine]);
  useEffect(() => () => engine.stop(false), [engine]);

  const tours = useMemo(() => {
    try {
      return visibleTours(TOURS, viewer);
    } catch {
      return [];
    }
  }, [viewer]);

  const start = useCallback(
    (id: string) => {
      const t = tours.find((x) => x.id === id);
      return t ? engine.start(t) : false;
    },
    [tours, engine],
  );

  // Checklist: dữ kiện từ dữ liệu thật, đọc lại khi đổi màn (tối đa mỗi 4 giây) và khi quay lại cửa sổ
  const showChecklist = viewer.permissions.includes(CHECKLIST_PERM);
  const [facts, setFacts] = useState<Facts>({});
  const lastLoad = useRef(0);
  const refresh = useCallback(
    (force = false) => {
      if (!showChecklist || !storage.get().enabled) return;
      const now = Date.now();
      if (!force && now - lastLoad.current < 4000) return;
      lastLoad.current = now;
      loadFacts(viewer)
        .then(setFacts)
        .catch(() => {});
    },
    [showChecklist, storage, viewer],
  );
  useEffect(() => {
    try {
      const ev = routeEvent(path);
      if (ev) storage.recordEvent(ev);
    } catch {
      /* bỏ qua */
    }
    refresh();
  }, [path, refresh, storage]);
  useEffect(() => {
    const f = () => refresh(true);
    window.addEventListener('focus', f);
    return () => window.removeEventListener('focus', f);
  }, [refresh]);
  useEffect(() => {
    if (state.enabled) refresh(true);
  }, [state.enabled, refresh]);

  // Tự hiện: tour Chào mừng lần đầu, hoặc What's New một lần sau khi cập nhật phiên bản
  const autoDone = useRef(false);
  useEffect(() => {
    if (autoDone.current || isQuietRoute(path)) return;
    autoDone.current = true;
    const tm = setTimeout(() => {
      try {
        const st = storage.get();
        const last = st.lastVersion;
        storage.setLastVersion(APP_VERSION);
        if (!st.enabled || engine.running) return;
        const first = autoStartTour(tours, viewer, st);
        if (first) return void engine.start(first);
        const wn = pendingWhatsNew(tours, last, APP_VERSION);
        if (wn && !st.seen[wn.id]) engine.start(wn);
      } catch (e) {
        console.warn('[onboarding] tự hiện tour lỗi', e);
      }
    }, 900);
    return () => clearTimeout(tm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const api = useMemo<OnbApi>(() => {
    let routeTours: TourDef[] = [];
    let checklist: OnbApi['checklist'] = null;
    try {
      routeTours = toursForRoute(tours, path, viewer);
      checklist = showChecklist ? computeChecklist(CHECKLIST, facts, state) : null;
    } catch {
      /* bỏ qua */
    }
    return {
      available: true,
      enabled: state.enabled,
      state,
      viewer,
      tours,
      routeTours,
      running,
      start,
      setEnabled: (v) => {
        if (!v) engine.stop(false);
        storage.setEnabled(v);
      },
      reset: () => {
        storage.reset();
        refresh(true);
      },
      setChecklist: (p) => storage.setChecklist(p),
      checklist,
    };
  }, [tours, path, viewer, showChecklist, facts, state, running, start, engine, storage, refresh]);

  const floating = state.enabled && !isQuietRoute(path) && !INLINE_HELP_ROUTES.some((r) => routeMatches(r, path));
  return (
    <OnbContext.Provider value={api}>
      {children}
      {floating && (
        <OnbBoundary>
          <HelpButton floating />
        </OnbBoundary>
      )}
    </OnbContext.Provider>
  );
}
