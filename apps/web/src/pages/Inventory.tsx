// SPDX-License-Identifier: GPL-3.0-or-later
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileSpreadsheet } from 'lucide-react';
import { api, download, errMsg } from '../lib/api.ts';
import { daysAgoIso, dt, money, qty, todayIso } from '../lib/format.ts';
import { toast } from '../lib/store.ts';
import { DateRange, rangeQs, type Range } from '../components/DateRange.tsx';
import { Alert, Badge, Button, Checkbox, Input, Modal, PageHeader, Select, Stat, Table } from '../components/ui.tsx';

export default function Inventory() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [card, setCard] = useState<{ variantId: string; name: string } | null>(null);
  const cats = useQuery({ queryKey: ['categories'], queryFn: () => api.get<any[]>('/categories') });
  const qs = `q=${encodeURIComponent(q)}&categoryId=${cat}&onlyLow=${onlyLow ? 1 : 0}`;
  const list = useQuery({ queryKey: ['balances', q, cat, onlyLow], queryFn: () => api.get<{ items: any[]; totalValueMinor: number }>(`/inventory/balances?${qs}`) });
  return (
    <div>
      <PageHeader
        title="Tồn kho"
        actions={
          <Button variant="outline" onClick={() => void download(`/inventory/balances?${qs}&format=xlsx`, 'ton-kho.xlsx').catch((e) => toast(errMsg(e), 'error'))}>
            <FileSpreadsheet size={16} /> Xuất Excel
          </Button>
        }
      />
      <div className="mb-4 grid grid-cols-3 gap-2 md:gap-4">
        <Stat label="Số mặt hàng" value={list.data?.items.length ?? 0} />
        <Stat label="Giá trị tồn (giá vốn bình quân)" value={money(list.data?.totalValueMinor ?? 0)} />
        <Stat label="Hết / âm tồn" value={list.data?.items.filter((i) => i.qtyMilli <= 0).length ?? 0} tone="red" />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Input className="w-72" placeholder="Tìm sản phẩm…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select className="w-48" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">Tất cả danh mục</option>
          {cats.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Checkbox checked={onlyLow} onChange={setOnlyLow} label="Chỉ hàng hết / âm" />
      </div>
      <Table
        rows={list.data?.items ?? []}
        rowKey={(r) => r.variantId}
        onRow={(r) => setCard({ variantId: r.variantId, name: r.name })}
        columns={[
          { key: 'sku', header: 'Mã', render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
          { key: 'n', header: 'Sản phẩm', render: (r) => r.name },
          { key: 'c', header: 'Danh mục', render: (r) => r.categoryName ?? '' },
          { key: 'q', header: 'Tồn', align: 'right', render: (r) => <span className={r.qtyMilli <= 0 ? 'font-semibold text-red-600' : ''}>{qty(r.qtyMilli)} {r.unitName}</span> },
          { key: 'a', header: 'Giá vốn BQ', align: 'right', render: (r) => money(r.avgCostMinor) },
          { key: 'v', header: 'Giá trị', align: 'right', render: (r) => money(r.valueMinor) },
          { key: 'l', header: 'Phát sinh gần nhất', render: (r) => dt(r.lastMovementAt) },
        ]}
      />
      {card && <StockCard variantId={card.variantId} name={card.name} onClose={() => setCard(null)} />}
    </div>
  );
}

export function StockCard({ variantId, name, onClose }: { variantId: string; name: string; onClose: () => void }) {
  const [range, setRange] = useState<Range>({ from: daysAgoIso(29), to: todayIso() });
  const c = useQuery({ queryKey: ['stock-card', variantId, range], queryFn: () => api.get<any>(`/inventory/stock-card/${variantId}?${rangeQs(range)}`) });
  return (
    <Modal open size="xl" onClose={onClose} title={`Thẻ kho: ${name}`}>
      <div className="mb-3">
        <DateRange value={range} onChange={setRange} />
      </div>
      {c.data && (
        <>
          {!c.data.reconciled && <Alert kind="error">Số tồn hiện tại không khớp tổng phát sinh — hãy chạy kiểm tra dữ liệu trong mục Giới thiệu và báo lỗi.</Alert>}
          <div className="mb-2 text-sm">
            Tồn đầu kỳ: <b>{qty(c.data.openingQtyMilli)}</b> {c.data.product.unitName} · Tồn hiện tại: <b>{qty(c.data.currentQtyMilli)}</b>
          </div>
          <Table
            rows={c.data.rows}
            rowKey={(r: any) => r.id}
            columns={[
              { key: 't', header: 'Thời gian', render: (r: any) => dt(r.at) },
              { key: 'k', header: 'Loại', render: (r: any) => <Badge color={r.inMilli ? 'green' : 'amber'}>{r.typeLabel}</Badge> },
              { key: 'd', header: 'Chứng từ', render: (r: any) => <span className="font-mono text-xs">{r.docNo}</span> },
              { key: 'i', header: 'Nhập', align: 'right', render: (r: any) => (r.inMilli ? qty(r.inMilli) : '') },
              { key: 'o', header: 'Xuất', align: 'right', render: (r: any) => (r.outMilli ? qty(r.outMilli) : '') },
              { key: 'b', header: 'Tồn sau', align: 'right', render: (r: any) => <b>{qty(r.balanceAfterMilli)}</b> },
              { key: 'c', header: 'Đơn giá vốn', align: 'right', render: (r: any) => money(r.unitCostMinor) },
            ]}
          />
        </>
      )}
    </Modal>
  );
}
