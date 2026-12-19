# Hướng dẫn trong ứng dụng (Product Tour / Onboarding)

Module `apps/web/src/onboarding/` chỉ khách từng bước ngay trên màn hình: tour Chào mừng, checklist người mới,
tour theo từng màn, trang **Hướng dẫn** để xem lại, khung **Có gì mới** theo số phiên bản. Viết cho HOLO POS
làm bản mẫu, thiết kế để chép nguyên thư mục sang các app HOLO khác cùng khuôn (bổ sung cho `docs/KHUON-DU-AN.md`).

## Nguyên tắc

- **Không đụng luồng nghiệp vụ**: không sửa server, API, service, DB. Trong giao diện chỉ thêm thuộc tính
  `data-tour="..."` vào JSX, bọc `OnboardingProvider` một lần ở `App.tsx`, thêm mục menu **Hướng dẫn**,
  nút ❓, thẻ bật/tắt trong Cài đặt và checklist ở Tổng quan.
- **Lỗi không lan ra app**: mọi thành phần của module nằm trong ranh giới lỗi riêng (`Boundary.tsx`),
  bộ chạy tour bọc `try/catch`. Không tìm thấy phần tử của một bước (sau khi chờ tối đa 5 giây, bước có
  điều kiện 1,2 giây) thì bỏ qua bước đó; lỗi khác thì dừng tour. App vẫn chạy bình thường.
- **Chạy offline**: Driver.js (MIT) cài qua npm, đóng gói cùng app, không dùng CDN.
- **Lưu trên máy**: trạng thái (đã xem, sự kiện, checklist thu gọn/ẩn, công tắc, phiên bản đã thấy) lưu
  `localStorage`, khóa `holo.onb.v1:<appId>:<storeId>:<userId>`. Không lưu gì trên server.
- **Lọc theo vai trò**: tour khai báo `perms` (giống quyền của menu) và/hoặc `roles`. Thu ngân chỉ thấy
  tour màn mình được dùng (Chào mừng, Bán hàng, Có gì mới). Checklist chỉ hiện cho người có `settings.manage`
  (chủ cửa hàng). Màn Thiết lập lần đầu và Đăng nhập nằm ngoài Provider nên không bao giờ có tour.
- **Tắt được**: Cài đặt > Hướng dẫn (hoặc trang Hướng dẫn) có công tắc, lưu theo tài khoản trên máy đó.
  Tắt hẳn khi build: `VITE_HOLO_ONBOARDING=off pnpm build` (trang Hướng dẫn vẫn còn phần chữ).

## Thành phần

| File | Vai trò |
| --- | --- |
| `adapter.ts` | **Chỗ nối duy nhất với app**: mã app, tên, số phiên bản, tài khoản đang đăng nhập (`useAccount`), gọi API (`apiGet`), ngôn ngữ, màn không hiện gì (`/print/`), màn có nút ❓ đặt sẵn, đường dẫn trang Hướng dẫn, văn bản hướng dẫn nhanh. |
| `tours/index.ts` | **Nội dung**: danh sách tour (`TOURS`), checklist (`CHECKLIST`), quyền thấy checklist. Chỉ là dữ liệu. |
| `facts.ts` | Dữ kiện cho checklist, đọc từ API GET có sẵn. |
| `i18n.en.ts`, `i18n.ts` | Bản dịch tiếng Anh của module (khóa = câu tiếng Việt gốc, như i18n của app); thiếu thì dùng từ điển chung, cuối cùng giữ tiếng Việt. |
| `types.ts` | Kiểu `TourDef`, `TourStep`, `ChecklistItemDef`, `OnbState`. |
| `storage.ts` | Đọc/ghi localStorage, chịu được dữ liệu hỏng, hết dung lượng. |
| `registry.ts` | Hàm thuần: lọc vai trò/quyền, tour của màn, tour tự hiện, tính checklist, bước theo thiết bị. |
| `version.ts` | So sánh phiên bản, chọn tour "Có gì mới" cần hiện. |
| `dom.ts` | Tìm phần tử `data-tour` **đang hiện** (bỏ phần tử bị ẩn theo bố cục), chờ phần tử render. |
| `engine.ts` | Bộ chạy tour trên Driver.js: chuyển màn khi bước có `route`, chờ phần tử, bỏ bước thiếu, tự sang bước khi người dùng làm xong (`advanceWhen`). |
| `Provider.tsx` | Tự hiện tour Chào mừng / Có gì mới, theo dõi đổi màn cho checklist, nút ❓ nổi. |
| `components.tsx` | Nút ❓, checklist, thẻ bật/tắt trong Cài đặt, trang Hướng dẫn. |
| `Boundary.tsx`, `context.ts`, `index.ts`, `onboarding.css` | Ranh giới lỗi, context (dùng ngoài Provider vẫn an toàn), API công khai, giao diện popover theo màu chủ đạo + chế độ tối. |
| `onboarding.test.ts` | Unit test + kiểm tra tĩnh mọi `data-tour` của tour có trong mã nguồn. |
| `scripts/tour-e2e.ts` | Playwright: kiểm tra selector trên màn hình thật (máy tính + điện thoại) và chạy hết từng tour, chụp ảnh. |

## Hoạt động

- **Tour Chào mừng** tự hiện ~1 giây sau khi chủ cửa hàng (`autoStartRoles: ['admin']`) đăng nhập lần đầu.
  Đóng giữa chừng cũng tính là đã xem (không làm phiền lại); xem lại ở trang Hướng dẫn.
- **Checklist 6 việc** (Tổng quan + trang Hướng dẫn): thông tin cửa hàng (đã có SĐT hoặc địa chỉ — `GET /settings`),
  sản phẩm đầu tiên (`GET /products`), nhập kho (có phiếu nhập đã xác nhận — `GET /inventory/receipts`),
  đơn bán đầu tiên (`GET /sales`): **tính từ dữ liệu thật**, không đếm lượt bấm. Hai việc không suy ra được từ
  dữ liệu: *In hóa đơn* (xong khi đã xem tour In hóa đơn hoặc đã mở trang in `/print/sale/...`), *Xem báo cáo*
  (xem tour hoặc đã mở màn `/reports`). Đọc lại khi đổi màn (tối đa 4 giây/lần) và khi quay lại cửa sổ.
  Bấm một việc chạy tour của việc đó. Thu gọn / ẩn được; mở lại ở trang Hướng dẫn.
- **Xem lại**: (a) nút ❓ — nổi ở góc dưới phải mọi màn, trên màn bán hàng nằm ở thanh tab đơn (và nổi ở màn
  Mở ca); màn chưa có tour thì mở trang Hướng dẫn; (b) trang **Hướng dẫn** (menu Quản trị, cạnh Giới thiệu):
  mọi tour tài khoản được xem, ✓ Đã xem / Mới / Có cập nhật, nút Xem / Xem lại, nút "Hiện lại hướng dẫn cho
  người mới" (xóa trạng thái đã xem, hiện lại checklist), công tắc bật/tắt, và nội dung
  `docs/user-guide/HUONG-DAN-NHANH.txt`; (c) bấm việc trong checklist.
- **Có gì mới**: tour có `whatsNewVersion`. Lần đầu mở app sau khi số phiên bản (`package.json`) tăng qua mốc đó,
  tour hiện một lần. Người dùng mới (chưa từng mở app) không thấy — họ xem tour Chào mừng.
- **Tour nhiều màn**: bước có `route` khác màn hiện tại thì chuyển màn rồi chờ phần tử.
- **Chuyển bước theo thao tác**: `advanceWhen: { appear: 'product-form' }` (phần tử xuất hiện) hoặc
  `{ route: '/products' }` (đã sang màn). Bộ chạy tự kiểm tra mỗi 300 ms, không chèn lệnh vào hàm nghiệp vụ.

## Thêm một tour

1. Gắn `data-tour="ten-moi"` vào phần tử trong JSX (phần tử có khung hiển thị; với component không nhận
   thuộc tính lạ thì bọc một `<div data-tour="...">`). Cùng tên có thể gắn ở cả bố cục máy tính và điện thoại:
   bộ chạy lấy phần tử **đang hiện** đầu tiên. `target` cũng nhận mảng tên để dự phòng
   (vd. `['nav-main', 'nav-mobile-menu']`).
2. Thêm `TourDef` vào `tours/index.ts`:

   ```ts
   const customers: TourDef = {
     id: 'customers',
     title: 'Khách hàng và công nợ',
     summary: 'Thêm khách, xem công nợ, thu nợ.',
     routes: ['/customers'],          // nút ❓ ở màn này chạy tour
     perms: ['customers.read'],       // ai được thấy
     steps: [
       { target: 'customers-add', route: '/customers', title: 'Thêm khách', body: '...', side: 'bottom' },
       { target: 'customer-form', optional: true, title: '...', body: '...' },
     ],
   };
   ```

   Trường của bước: `target`, `route`, `title`, `body`, `side`, `optional` (bước có điều kiện, thiếu không
   báo lỗi), `device: 'desktop' | 'mobile'`, `advanceWhen`. Sửa nội dung lớn: tăng `version` của tour để người
   đã xem thấy nhãn "Có cập nhật".
3. Thêm bản dịch tiếng Anh cho mọi câu vào `i18n.en.ts` (test báo câu thiếu).
4. `TZ=UTC pnpm test` (kiểm tra tĩnh selector + bản dịch), rồi chạy `scripts/tour-e2e.ts` trên app đang chạy.

**Tour Có gì mới** cho bản mới: thêm `TourDef` với `whatsNewVersion: 'x.y.z'` (bằng số phiên bản sẽ phát hành),
bước đầu không có `target` (hộp giữa màn hình), các bước sau chỉ vào tính năng mới.

## Kiểm thử

```bash
TZ=UTC pnpm test        # gồm apps/web/src/onboarding/onboarding.test.ts
pnpm typecheck && pnpm lint && pnpm build

# Trên app đang chạy (Edge hoặc Chrome có sẵn trên máy; tài khoản thử, không dùng dữ liệu thật):
POS_E2E_URL=http://127.0.0.1:47871 POS_E2E_USER=<chủ> POS_E2E_PASS=<mk> \
POS_E2E_USER2=<thu ngân> POS_E2E_PASS2=<mk> POS_E2E_SHOTS=./tour-shots node scripts/tour-e2e.ts
```

Kịch bản e2e báo lỗi (thoát mã 1) nếu phần tử `data-tour` của một bước không có trên màn hình tương ứng
(trừ bước `optional`), nếu tour không hiện popover, hoặc còn lớp phủ sau bước cuối. Nó mở ca nếu chưa mở.

## Chép sang app HOLO khác (Salon, Cafe, Eat...)

**Chép nguyên** (không cần sửa):

- `apps/web/src/onboarding/` gồm `types.ts`, `storage.ts`, `registry.ts`, `version.ts`, `dom.ts`, `engine.ts`,
  `i18n.ts`, `Boundary.tsx`, `context.ts`, `Provider.tsx`, `components.tsx`, `index.ts`, `onboarding.css`,
  `onboarding.test.ts` (sửa phần test riêng của POS: danh sách tour theo vai trò, 6 việc checklist).
- `scripts/tour-e2e.ts` (sửa khóa localStorage `holo.onb.v1:pos:` nếu đổi `APP_ID`).

**Sửa theo app**:

1. `adapter.ts`: `APP_ID` (vd. `salon`), `APP_NAME`, đường dẫn import `store`/`api`/`i18n` (khuôn giống POS thì
   giữ nguyên), `INLINE_HELP_ROUTES` (màn tự đặt nút ❓, vd. màn bán hàng/đặt lịch toàn màn hình),
   `QUICK_GUIDE_TEXT` (đặt `null` nếu app không có `docs/user-guide/HUONG-DAN-NHANH.txt`).
2. `tours/index.ts`: viết lại tour theo màn của app, `CHECKLIST` + `CHECKLIST_PERM`.
3. `facts.ts`: dữ kiện checklist từ API GET của app.
4. `i18n.en.ts`: giữ phần "Giao diện chung" + "Checklist", thay phần nội dung tour.
5. `Provider.tsx` › `routeEvent`: sự kiện điều hướng dùng cho checklist (vd. đã mở trang in, màn báo cáo).

**Gắn vào app** (mỗi chỗ vài dòng):

1. `apps/web/package.json`: `pnpm --filter <web> add driver.js`; gốc: `pnpm add -Dw playwright-core` (cho e2e).
2. `App.tsx`: bọc phần đã đăng nhập bằng `<OnboardingProvider>` (cả nhánh trang in để theo dõi in);
   thêm `<Route path="/guide" element={<Guide />} />` với `const Guide = lazy(() => import('./onboarding/components.tsx'))`.
3. `Layout.tsx`: mục menu `{ to: '/guide', label: 'Hướng dẫn', icon: <BookOpen size={18} /> }` cạnh Giới thiệu;
   `data-tour="nav-main"` cho thanh menu (dọc và ngang), `nav-mobile-menu` cho nút menu điện thoại,
   `nav-pos` (hoặc tên màn chính của app) nếu tour Chào mừng chỉ vào đó.
4. `packages/shared/src/i18n/en/admin.ts`: `'Hướng dẫn': 'Guide'` (nhãn menu dịch bằng từ điển chung).
5. Tổng quan: `<OnboardingChecklist />` dưới tiêu đề. Cài đặt: `<OnboardingSettingsCard />` (cả nhánh không phải quản trị).
6. Màn toàn màn hình không có nút nổi: `<TourHelpButton />` ở thanh trên của màn đó.
7. `LangSwitch.tsx`: `data-tour="lang-switch"`; `Appearance.tsx`: bọc `<div data-tour="settings-appearance">` (nếu tour dùng).
8. `data-tour` cho các màn có tour.

## Giới hạn hiện tại

- Trạng thái lưu theo máy: đổi máy/trình duyệt thì tour Chào mừng hiện lại (chấp nhận được, không sửa server).
- Việc "In hóa đơn" chỉ đánh dấu khi xem tour hoặc mở trang in trong app; in im lặng qua launcher không đi qua
  trang `/print/` của cửa sổ đó thì không đếm.
- Hướng dẫn dạng chữ chỉ có tiếng Việt.
