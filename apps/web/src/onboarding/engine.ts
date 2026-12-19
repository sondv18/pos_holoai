// SPDX-License-Identifier: GPL-3.0-or-later
// Bộ chạy tour trên nền Driver.js (MIT, đóng gói cùng app, chạy offline).
// - Mỗi bước tự tìm phần tử (chờ render, có hạn giờ), không thấy thì bỏ qua bước.
// - Bước có route: tự chuyển màn trước khi hiện (tour qua nhiều màn).
// - advanceWhen: tự sang bước sau khi người dùng làm xong thao tác (đổi màn / phần tử xuất hiện).
// - Mọi lỗi đều bị nuốt: tour dừng lại, ứng dụng chạy bình thường.
import { driver, type Driver } from 'driver.js';
import type { TourDef, TourStep } from './types.ts';
import { findTarget, isDesktop, waitForTarget } from './dom.ts';
import { routeMatches, stepsForDevice } from './registry.ts';
import { ot } from './i18n.ts';

export interface EngineDeps {
  navigate: (path: string) => void;
  getPath: () => string;
  /** Gọi khi tour kết thúc. completed = đi tới bước cuối; shown = số bước đã hiện. */
  onEnd: (tour: TourDef, r: { completed: boolean; shown: number }) => void;
}

const WAIT_MS = 5000;
const WAIT_OPTIONAL_MS = 1200;

export class TourEngine {
  private drv: Driver | null = null;
  private tour: TourDef | null = null;
  private steps: TourStep[] = [];
  private index = -1;
  private shown = 0;
  private ctrl: AbortController | null = null;
  private watch: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<() => void>();
  private readonly deps: EngineDeps;

  constructor(deps: EngineDeps) {
    this.deps = deps;
  }

  get running(): TourDef | null {
    return this.tour;
  }

  subscribe(l: () => void) {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  }

  private emit() {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch {
        /* bỏ qua */
      }
    });
  }

  start(tour: TourDef): boolean {
    try {
      this.stop(false);
      const steps = stepsForDevice(tour, isDesktop());
      if (!steps.length) return false;
      this.tour = tour;
      this.steps = steps;
      this.index = -1;
      this.shown = 0;
      this.drv = driver({
        animate: true,
        smoothScroll: true,
        allowClose: true,
        overlayOpacity: 0.55,
        stagePadding: 6,
        stageRadius: 8,
        popoverClass: 'holo-tour',
        showButtons: ['next', 'previous', 'close'],
        // Đang chờ phần tử của bước sau thì bỏ qua bấm thêm (tránh nhảy cóc)
        onNextClick: () => {
          if (!this.ctrl) void this.go(this.index + 1, 1);
        },
        onPrevClick: () => {
          if (!this.ctrl) void this.go(this.index - 1, -1);
        },
        onCloseClick: () => this.stop(false),
        // Esc / bấm ra ngoài: Driver gọi hook này thay vì tự hủy
        onDestroyStarted: () => this.stop(false),
      });
      this.emit();
      void this.go(0, 1);
      return true;
    } catch (e) {
      console.warn('[onboarding] không mở được tour', e);
      this.stop(false);
      return false;
    }
  }

  /** Dừng tour. completed = đã đi hết. */
  stop(completed: boolean) {
    const tour = this.tour;
    const shown = this.shown;
    this.ctrl?.abort();
    this.ctrl = null;
    this.clearWatch();
    const d = this.drv;
    this.drv = null;
    this.tour = null;
    this.index = -1;
    try {
      if (d?.isActive()) d.destroy();
    } catch {
      /* bỏ qua */
    }
    if (tour) {
      try {
        this.deps.onEnd(tour, { completed, shown });
      } catch {
        /* bỏ qua */
      }
      this.emit();
    }
  }

  private clearWatch() {
    if (this.watch) clearInterval(this.watch);
    this.watch = null;
  }

  private async go(i: number, dir: 1 | -1): Promise<void> {
    const tour = this.tour;
    if (!tour || !this.drv) return;
    this.ctrl?.abort();
    this.clearWatch();
    const ctrl = new AbortController();
    this.ctrl = ctrl;
    try {
      // Tìm bước hiện được theo hướng đi; hết bước => xong tour
      for (let k = i; ; k += dir) {
        if (k < 0) {
          dir = 1;
          k = 0;
        }
        if (k >= this.steps.length) return this.stop(true);
        const step = this.steps[k]!;
        if (step.route && !routeMatches(step.route, this.deps.getPath())) {
          this.deps.navigate(step.route);
          // Chờ màn mới vẽ xong, tránh bắt nhầm phần tử cùng tên còn ở màn cũ
          await this.settleRoute(step.route, ctrl.signal);
          if (ctrl.signal.aborted || this.tour !== tour) return;
        }
        let el: HTMLElement | null = null;
        if (step.target) {
          el = await waitForTarget(step.target, step.optional ? WAIT_OPTIONAL_MS : WAIT_MS, ctrl.signal);
          if (ctrl.signal.aborted || this.tour !== tour) return;
          if (!el) continue; // không thấy phần tử: bỏ qua bước
        }
        this.ctrl = null;
        this.show(k, step, el);
        return;
      }
    } catch (e) {
      console.warn('[onboarding] lỗi khi chạy tour', e);
      this.stop(false);
    }
  }

  private settleRoute(route: string, signal: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      const end = Date.now() + 3000;
      const tick = () => {
        if (signal.aborted) return resolve();
        if (routeMatches(route, this.deps.getPath()) || Date.now() > end) return void setTimeout(resolve, 150);
        setTimeout(tick, 50);
      };
      tick();
    });
  }

  private show(k: number, step: TourStep, el: HTMLElement | null, again = false) {
    const d = this.drv;
    if (!d) return;
    this.index = k;
    if (!again) this.shown++;
    const last = k === this.steps.length - 1;
    d.highlight({
      element: el ?? undefined,
      popover: {
        title: ot(step.title),
        description: ot(step.body),
        side: step.side,
        align: 'start',
        showButtons: ['next', 'previous', 'close'],
        onPopoverRender: (p) => {
          try {
            p.nextButton.textContent = last ? ot('Xong') : ot('Tiếp');
            p.previousButton.textContent = ot('Trước');
            p.previousButton.style.display = k === 0 ? 'none' : '';
            p.previousButton.disabled = false;
            p.nextButton.disabled = false;
            p.closeButton.setAttribute('aria-label', ot('Đóng'));
            p.progress.textContent = ot('Bước {current}/{total}', { current: k + 1, total: this.steps.length });
            p.progress.style.display = 'block';
            p.wrapper.dataset.tourStep = `${this.tour?.id ?? ''}:${k}`;
          } catch {
            /* bỏ qua */
          }
        },
      },
    });
    // Theo dõi trong lúc bước đang hiện:
    // - advanceWhen: người dùng làm xong thao tác => sang bước sau;
    // - phần tử bị vẽ lại (React thay nút DOM) => tìm lại và khoanh lại.
    const adv = step.advanceWhen;
    this.clearWatch();
    this.watch = setInterval(() => {
      try {
        if (this.index !== k || this.ctrl) return;
        if (adv && ((adv.route && routeMatches(adv.route, this.deps.getPath())) || (adv.appear && !!findTarget(adv.appear)))) return void this.go(k + 1, 1);
        if (el && !el.isConnected && step.target) {
          const again = findTarget(step.target);
          if (again) this.show(k, step, again, true);
        }
      } catch {
        this.clearWatch();
      }
    }, 300);
  }
}
