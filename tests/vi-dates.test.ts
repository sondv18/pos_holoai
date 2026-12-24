// SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { translate, translateMessage, viDates } from '../packages/shared/src/i18n/index.ts';

describe('ngày hiện trên màn hình', () => {
  it('đổi ngày kiểu máy thành ngày/tháng/năm, giữ nguyên mã phiếu và mốc giờ', () => {
    expect(viDates('Ngày 2026-12-24 đã kiểm két')).toBe('Ngày 24/12/2026 đã kiểm két');
    expect(viDates('2026-12-01 → 2026-12-31')).toBe('01/12/2026 → 31/12/2026');
    expect(viDates('HD-2026-12-24')).toBe('HD-2026-12-24');
    expect(viDates('2026-12-24-01')).toBe('2026-12-24-01');
    expect(viDates('2026-12-24T07:00:00Z')).toBe('2026-12-24T07:00:00Z');
    expect(viDates(null)).toBe('');
  });
  it('áp dụng cho tham số câu dịch và thông báo từ máy chủ', () => {
    expect(translate('vi', 'Từ {from}', { from: '2026-12-24' })).toBe('Từ 24/12/2026');
    expect(translateMessage('vi', 'Đã có lịch ngày 2026-12-24')).toBe('Đã có lịch ngày 24/12/2026');
  });
});
