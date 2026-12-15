// SPDX-License-Identifier: GPL-3.0-or-later
import { create } from 'zustand';
import type { MeDto, Permission } from '@pos/shared';

interface Toast {
  id: number;
  kind: 'ok' | 'error' | 'info';
  text: string;
}

interface AppState {
  /** 'server' = cài trên máy chủ, truy cập qua Internet; 'desktop' = chạy trên một máy. */
  mode: 'desktop' | 'server';
  setMode: (m: 'desktop' | 'server') => void;
  me: MeDto | null;
  setMe: (m: MeDto | null) => void;
  can: (p: Permission) => boolean;
  toasts: Toast[];
  toast: (text: string, kind?: Toast['kind']) => void;
  dismiss: (id: number) => void;
}

let seq = 0;
export const useApp = create<AppState>((set, get) => ({
  mode: 'desktop',
  setMode: (mode) => set({ mode }),
  me: null,
  setMe: (me) => set({ me }),
  can: (p) => !!get().me?.permissions.includes(p),
  toasts: [],
  toast: (text, kind = 'ok') => {
    const id = ++seq;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, kind, text }] }));
    setTimeout(() => get().dismiss(id), kind === 'error' ? 6000 : 3000);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const toast = (text: string, kind?: Toast['kind']) => useApp.getState().toast(text, kind);
