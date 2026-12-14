// SPDX-License-Identifier: GPL-3.0-or-later
// Dữ liệu mẫu để dùng thử (chọn trong wizard). Toàn bộ hàng mẫu có tiền tố mã "DEMO".
import type { Row } from '../db/database.ts';
import type { AppContext } from '../core/context.ts';
import { loadActor } from './auth.ts';
import { saveCategory, saveProduct } from './catalog.ts';
import { confirmReceipt, saveReceipt } from './inventory.ts';
import { saveCustomer, saveSupplier } from './partners.ts';

export function seedSampleData(ctx: AppContext, adminId: string): void {
  const actor = loadActor(ctx, adminId, 'seed')!;
  const unit = (name: string) => ctx.db.get<Row>('SELECT id FROM units WHERE name = ?', name)!.id as string;
  const cat = {
    drink: saveCategory(ctx, actor, null, { name: 'Đồ uống', active: true }),
    food: saveCategory(ctx, actor, null, { name: 'Thực phẩm khô', active: true }),
    elec: saveCategory(ctx, actor, null, { name: 'Điện nước', active: true }),
    home: saveCategory(ctx, actor, null, { name: 'Gia dụng', active: true }),
  };
  const P = (sku: string, name: string, categoryId: string, units: { u: string; f: number; retail: number; whole?: number; bc?: string }[]) =>
    saveProduct(ctx, actor, null, {
      sku,
      name,
      categoryId,
      trackInventory: true,
      active: true,
      units: units.map((x) => ({
        unitId: unit(x.u),
        factor: x.f,
        isBase: x.f === 1,
        retailPriceMinor: x.retail,
        wholesalePriceMinor: x.whole ?? null,
        barcodes: x.bc ? [x.bc] : [],
        active: true,
      })),
    });
  const ids: Record<string, string> = {};
  ids.coca = P('DEMO01', 'Nước ngọt Cola lon 330ml', cat.drink, [
    { u: 'Lon', f: 1, retail: 10000, whole: 9000, bc: '2000000000015' },
    { u: 'Lốc', f: 6, retail: 57000, whole: 53000, bc: '2000000000022' },
    { u: 'Thùng', f: 24, retail: 220000, whole: 205000, bc: '2000000000039' },
  ]);
  ids.water = P('DEMO02', 'Nước suối chai 500ml', cat.drink, [
    { u: 'Chai', f: 1, retail: 5000, whole: 4200, bc: '2000000000046' },
    { u: 'Thùng', f: 24, retail: 110000, whole: 98000, bc: '2000000000053' },
  ]);
  ids.noodle = P('DEMO03', 'Mì gói tôm chua cay', cat.food, [
    { u: 'Gói', f: 1, retail: 4500, whole: 4000, bc: '2000000000060' },
    { u: 'Thùng', f: 30, retail: 125000, whole: 115000, bc: '2000000000077' },
  ]);
  ids.sugar = P('DEMO04', 'Đường cát trắng', cat.food, [{ u: 'Kg', f: 1, retail: 25000, whole: 22000, bc: '2000000000084' }]);
  ids.wire = P('DEMO05', 'Dây điện đôi 2x1.5', cat.elec, [
    { u: 'Mét', f: 1, retail: 12345, whole: 11000, bc: '2000000000091' },
    { u: 'Cuộn', f: 100, retail: 1150000, whole: 1050000, bc: '2000000000107' },
  ]);
  ids.bulb = P('DEMO06', 'Bóng đèn LED 9W', cat.elec, [{ u: 'Cái', f: 1, retail: 35000, whole: 30000, bc: '2000000000114' }]);
  ids.soap = P('DEMO07', 'Nước rửa chén 750ml', cat.home, [{ u: 'Chai', f: 1, retail: 28000, whole: 25000, bc: '2000000000121' }]);

  const sup = saveSupplier(ctx, actor, null, { name: 'Đại lý Mẫu', phone: '0900000000', address: null, note: 'Dữ liệu mẫu', active: true });
  const wholesale = ctx.db.get<Row>("SELECT id FROM customer_groups WHERE code = 'SI'")!.id as string;
  saveCustomer(ctx, actor, null, { name: 'Anh Thợ Điện (mẫu)', phone: '0911111111', groupId: wholesale, creditLimitMinor: 2000000, address: null, taxCode: null, note: 'Khách sỉ mẫu', active: true });
  saveCustomer(ctx, actor, null, { name: 'Chị Hàng Xóm (mẫu)', phone: '0922222222', groupId: null, creditLimitMinor: 500000, address: null, taxCode: null, note: null, active: true });

  const baseUnitOf = (productId: string) =>
    ctx.db.get<Row>('SELECT pu.id FROM product_units pu JOIN product_variants v ON v.id = pu.variant_id WHERE v.product_id = ? AND pu.is_base = 1', productId)!.id as string;
  const rid = saveReceipt(ctx, actor, null, {
    supplierId: sup,
    note: 'Tồn đầu kỳ (dữ liệu mẫu)',
    items: [
      { productUnitId: baseUnitOf(ids.coca), qtyMilli: 48000, unitCostMinor: 7500 },
      { productUnitId: baseUnitOf(ids.water), qtyMilli: 48000, unitCostMinor: 3500 },
      { productUnitId: baseUnitOf(ids.noodle), qtyMilli: 60000, unitCostMinor: 3500 },
      { productUnitId: baseUnitOf(ids.sugar), qtyMilli: 20000, unitCostMinor: 19000 },
      { productUnitId: baseUnitOf(ids.wire), qtyMilli: 200000, unitCostMinor: 9000 },
      { productUnitId: baseUnitOf(ids.bulb), qtyMilli: 30000, unitCostMinor: 22000 },
      { productUnitId: baseUnitOf(ids.soap), qtyMilli: 20000, unitCostMinor: 20000 },
    ],
  });
  confirmReceipt(ctx, actor, rid);
}
