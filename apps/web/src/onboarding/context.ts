// SPDX-License-Identifier: GPL-3.0-or-later
import { createContext, useContext } from 'react';
import type { ChecklistRow, OnbState, TourDef, Viewer } from './types.ts';

export interface OnbApi {
  /** Module hoạt động (không bị tắt khi build, đã đăng nhập). */
  available: boolean;
  /** Người dùng bật hướng dẫn (Cài đặt). */
  enabled: boolean;
  state: OnbState;
  viewer: Viewer | null;
  /** Tour người dùng được xem (đã lọc vai trò/quyền). */
  tours: TourDef[];
  /** Tour của màn hiện tại (nút ❓). */
  routeTours: TourDef[];
  running: TourDef | null;
  start: (tourId: string) => boolean;
  setEnabled: (v: boolean) => void;
  reset: () => void;
  setChecklist: (patch: Partial<OnbState['checklist']>) => void;
  /** null = người dùng không thấy checklist (không phải chủ cửa hàng). */
  checklist: ChecklistRow[] | null;
}

const noop: OnbApi = {
  available: false,
  enabled: false,
  state: { enabled: false, seen: {}, events: {}, checklist: { hidden: true, collapsed: false }, lastVersion: null },
  viewer: null,
  tours: [],
  routeTours: [],
  running: null,
  start: () => false,
  setEnabled: () => {},
  reset: () => {},
  setChecklist: () => {},
  checklist: null,
};

export const OnbContext = createContext<OnbApi>(noop);
/** Dùng ngoài Provider vẫn an toàn: trả về bản "không làm gì". */
export const useOnboarding = () => useContext(OnbContext);
