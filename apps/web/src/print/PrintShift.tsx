// SPDX-License-Identifier: GPL-3.0-or-later
import { useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.ts';
import { dt, money } from '../lib/format.ts';
import { Line, PrintShell } from './PrintShell.tsx';

export default function PrintShift() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['print-shift', id], queryFn: () => api.get<any>(`/shifts/${id}`) });
  const s = q.data;
  return (
    <PrintShell ready={!!s}>
      {() =>
        s && (
          <>
            <div className="c big">PHIẾU KẾT CA</div>
            <div>Thu ngân: {s.cashierName}</div>
            <div>Mở ca: {dt(s.openedAt)}</div>
            <div>Kết ca: {s.closedAt ? dt(s.closedAt) : '(đang mở)'}</div>
            <hr />
            <Line l="Tiền đầu ca" r={money(s.openingCashMinor)} />
            <Line l="+ Bán tiền mặt" r={money(s.cashSalesMinor)} />
            <Line l="- Hoàn TM do hủy" r={money(s.cashVoidRefundMinor)} />
            <Line l="+ Thu nợ tiền mặt" r={money(s.debtCollectedCashMinor)} />
            <Line l="TM dự kiến" r={money(s.expectedCashMinor)} b />
            {s.countedCashMinor !== null && (
              <>
                <Line l="TM thực tế" r={money(s.countedCashMinor)} b />
                <Line l="Chênh lệch" r={money(s.diffMinor)} b />
              </>
            )}
            <hr />
            <Line l={`Doanh thu (${s.completedCount} đơn)`} r={money(s.revenueMinor)} b />
            <Line l="Chuyển khoản" r={money(s.transferSalesMinor)} />
            <Line l="Thẻ" r={money(s.cardSalesMinor)} />
            <Line l="Bán ghi nợ" r={money(s.debtSoldMinor)} />
            <Line l="Thu nợ chuyển khoản" r={money(s.debtCollectedTransferMinor)} />
            <Line l={`Đơn hủy (${s.voidedCount})`} r={money(s.voidedTotalMinor)} />
            {s.note && (
              <>
                <hr />
                <div>Ghi chú: {s.note}</div>
              </>
            )}
            <hr />
            <div className="row" style={{ marginTop: 16 }}>
              <span>Thu ngân ký</span>
              <span>Quản lý ký</span>
            </div>
            <div style={{ height: 40 }} />
          </>
        )
      }
    </PrintShell>
  );
}
