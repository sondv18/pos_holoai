// SPDX-License-Identifier: GPL-3.0-or-later
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { api, download, errMsg } from '../lib/api.ts';
import { dt } from '../lib/format.ts';
import { toast, useApp } from '../lib/store.ts';
import { Alert, Button, Card, PageHeader } from '../components/ui.tsx';

export default function About() {
  const can = useApp((s) => s.can);
  const info = useQuery({ queryKey: ['system-info'], queryFn: () => api.get<any>('/system/info') });
  const upd = useQuery({ queryKey: ['update-check'], queryFn: () => api.get<any>('/system/update-check') });
  const i = info.data;
  const integrity = i?.integrity ? JSON.parse(i.integrity) : null;
  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader title="Giới thiệu" />
      <Card title="POS HoloAI">
        <div className="space-y-2 text-sm">
          <p>Phần mềm bán hàng chạy cục bộ trên máy tính Windows dành cho cửa hàng bán lẻ nhỏ: tạp hóa, vật tư, điện nước, phụ tùng. Dữ liệu lưu hoàn toàn trên máy của bạn, không cần Internet.</p>
          <p>
            Đây là <b>phần mềm tự do</b>, phát hành theo giấy phép <b>GNU GPL phiên bản 3 hoặc mới hơn</b>. Bạn được dùng miễn phí, sao chép, sửa đổi và chia sẻ lại; khi phân phối bản sửa đổi phải công bố mã nguồn theo cùng giấy phép. Phần mềm được cung cấp
            “nguyên trạng”, <b>không có bảo hành</b>.
          </p>
          <p>Hóa đơn in từ phần mềm là phiếu bán hàng nội bộ, không phải hóa đơn điện tử theo quy định thuế.</p>
        </div>
      </Card>
      <Card title="Phiên bản & hệ thống">
        {i && (
          <div className="grid grid-cols-2 gap-1 text-sm">
            <span>Phiên bản</span>
            <b>{i.version}</b>
            <span>Cấu trúc dữ liệu</span>
            <span>{i.schema}</span>
            <span>Node.js / SQLite</span>
            <span>
              {i.node} / {i.sqlite}
            </span>
            {i.dataDir && (
              <>
                <span>Thư mục dữ liệu</span>
                <span className="break-all font-mono text-xs">{i.dataDir}</span>
              </>
            )}
            <span>Kiểm tra toàn vẹn gần nhất</span>
            <span>{integrity ? `${dt(integrity.at)} · ${integrity.result === 'ok' ? 'Tốt' : integrity.result}${integrity.stockMismatch ? ` · lệch tồn ${integrity.stockMismatch} mã` : ''}` : '—'}</span>
          </div>
        )}
        {upd.data?.enabled && (
          <div className="mt-3">
            {upd.data.newer ? (
              <Alert kind="info">
                Có bản mới {upd.data.latest}.{' '}
                <a className="font-semibold underline" href={upd.data.url} target="_blank" rel="noreferrer">
                  Tải về
                </a>
              </Alert>
            ) : upd.data.error ? (
              <div className="text-xs text-slate-500">{upd.data.error}</div>
            ) : (
              <div className="text-xs text-emerald-700">Bạn đang dùng bản mới nhất.</div>
            )}
          </div>
        )}
        {can('settings.manage') && (
          <Button className="mt-3" variant="outline" onClick={() => void download('/system/diagnostics', 'chan-doan.json').catch((e) => toast(errMsg(e), 'error'))}>
            <Download size={16} /> Tải gói chẩn đoán (để báo lỗi)
          </Button>
        )}
      </Card>
      <Card title="Thành phần mã nguồn mở">
        <p className="text-sm text-slate-600">
          Sử dụng Node.js, SQLite, Fastify, React, Tailwind CSS, TanStack Query, Zustand, Zod, ExcelJS, fflate, qrcode, lucide-react… Danh sách đầy đủ và giấy phép từng thành phần nằm trong file THIRD_PARTY_LICENSES.txt cài kèm.
        </p>
      </Card>
    </div>
  );
}
