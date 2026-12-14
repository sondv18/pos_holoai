// SPDX-License-Identifier: GPL-3.0-or-later
import { useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.ts';
import { dt, money, METHOD_LABEL } from '../lib/format.ts';
import { Line, PrintShell } from './PrintShell.tsx';

export default function PrintDebt() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['print-debt', id], queryFn: () => api.get<any>(`/debt-payments/${id}`) });
  const p = q.data;
  return (
    <PrintShell ready={!!p}>
      {() =>
        p && (
          <>
            <div className="c big">PHIẾU THU NỢ</div>
            <div className="c">Số: {p.docNo}</div>
            <div className="c">{dt(p.paidAt)}</div>
            <hr />
            <div>Khách hàng: {p.customerName}</div>
            <div>Hình thức: {METHOD_LABEL[p.method] ?? p.method}</div>
            {p.note && <div>Ghi chú: {p.note}</div>}
            <hr />
            <Line l="Số tiền thu" r={money(p.amountMinor)} b />
            <Line l="Còn nợ" r={money(p.balanceAfterMinor)} />
            <hr />
            <div>Người thu: {p.cashierName}</div>
            <div className="row" style={{ marginTop: 16 }}>
              <span>Khách hàng ký</span>
              <span>Người thu ký</span>
            </div>
            <div style={{ height: 40 }} />
          </>
        )
      }
    </PrintShell>
  );
}
