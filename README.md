# HOLO POS

Phần mềm bán hàng cho cửa hàng nhỏ (tạp hóa, vật tư, điện nước, phụ tùng), dùng theo một trong hai cách:

- **Cài trên một máy Windows** tại quầy: không cần Internet, dữ liệu nằm trên máy của bạn.
- **Cài lên máy chủ (VPS)**: chủ và nhân viên vào bằng trình duyệt Chrome từ bất cứ đâu, kể cả điện thoại 4G.

 Phần mềm tự do, giấy phép **GPL-3.0-or-later**, dùng miễn phí, phi thương mại.

## Tính năng chính

- Bán hàng nhanh: nhiều đơn tạm song song, quét mã vạch (máy quét USB), tìm không dấu, phím tắt F1–F10.
- Đơn vị quy đổi (Lon/Lốc/Thùng), bán số lẻ (kg, mét), giá lẻ / giá sỉ theo nhóm khách.
- Thanh toán tiền mặt / chuyển khoản (VietQR) / thẻ / kết hợp / ghi nợ.
- Ca làm việc bắt buộc, đối chiếu tiền mặt khi kết ca.
- Phân quyền Chủ cửa hàng / Quản lý / Thu ngân; hạn mức giảm giá cấu hình được, duyệt bằng PIN quản lý.
- Kho: nhập hàng, giá vốn bình quân di động, kiểm kê, xuất hủy, thẻ kho.
- Công nợ khách hàng, thu nợ, hạn mức nợ, tuổi nợ.
- Báo cáo doanh thu, lãi gộp, xuất Excel/CSV.
- In hóa đơn nhiệt 58/80mm, in tem mã vạch (EAN-13 / Code 128).
- Sao lưu tự động (mỗi ngày, khi kết ca, khi thoát), sao lưu ra USB/thư mục đám mây, mã hóa tùy chọn, khôi phục có kiểm tra.

## Cài đặt (người dùng)

Tải tại [trang Releases](https://github.com/sondv18/pos_holoai/releases): `PosHoloAI-<phiên bản>-Setup.exe` (cài cho người dùng hiện tại, không cần quyền Administrator) hoặc bản `portable.zip` (giải nén và chạy `PosHoloAI.exe`). Yêu cầu Windows 10/11 64-bit có Microsoft Edge. Xem [hướng dẫn nhanh](docs/user-guide/HUONG-DAN-NHANH.txt).

## Cài lên máy chủ (VPS, từ bản 2.0)

Một lệnh trên VPS Ubuntu/Debian (Docker + HTTPS tự động):

```bash
curl -fsSL https://raw.githubusercontent.com/sondv18/pos_holoai/main/deploy/install.sh -o install.sh
sudo bash install.sh
```

Chi tiết: [Cài HOLO POS lên máy chủ](docs/user-guide/cai-dat-may-chu-vps.md). Image: `ghcr.io/sondv18/pos_holoai`.

## Phát triển

Mã nguồn: https://github.com/sondv18/pos_holoai


Yêu cầu: Node.js ≥ 26 (dùng `node:sqlite`), pnpm 10, Windows để build launcher.

```powershell
pnpm install
pnpm test            # kiểm thử (vitest) - gồm kịch bản nghiệm thu T01–T24
pnpm typecheck
pnpm build           # build web (Vite) + bundle server (esbuild)
pnpm package         # đóng gói release/ (launcher C#, runtime Node, portable zip, Setup.exe nếu có NSIS)
```

Chạy thử khi phát triển: `pnpm --filter @pos/server dev` (cổng 47820, dữ liệu theo `POS_DATA_DIR`) và `pnpm --filter @pos/web dev` (Vite proxy `/api`).

Cấu trúc:

| Thư mục | Nội dung |
|---|---|
| `apps/server` | Fastify + node:sqlite, nghiệp vụ trong `src/application`, HTTP trong `src/http` |
| `apps/web` | React + Vite + Tailwind, màn POS tại `src/pages/pos` |
| `packages/shared` | Tiền tệ số nguyên, VietQR, mã vạch, phân quyền, schema zod dùng chung |
| `launcher` | Launcher C# .NET Framework 4.8 (khay hệ thống, chạy server ẩn, mở Edge `--app`) |
| `installer` | Script NSIS |
| `docs` | Yêu cầu (SRS), kiến trúc, ADR, hướng dẫn |

## Giấy phép

Copyright © HOLO POS contributors. Phát hành theo [GNU GPL v3 hoặc mới hơn](LICENSE). Phần mềm cung cấp "nguyên trạng", không bảo hành. Các thành phần bên thứ ba giữ giấy phép riêng (xem `THIRD_PARTY_LICENSES.txt` trong bản phát hành).

## Miễn trừ trách nhiệm, điều khoản bổ sung, bảo mật

HOLO POS được cung cấp **nguyên trạng, không có bảo hành**. Tác giả chỉ chịu trách nhiệm về bản phát hành chính thức tại kho mã này; **bản do người khác sửa đổi, đóng gói lại hoặc tải từ nguồn khác thuộc trách nhiệm của người sửa đổi, phân phối**, kể cả lỗi bảo mật do họ gây ra.

- [MIEN-TRU-TRACH-NHIEM.md](MIEN-TRU-TRACH-NHIEM.md): miễn trừ trách nhiệm (tiếng Việt, có tóm tắt tiếng Anh).
- [DIEU-KHOAN-BO-SUNG.md](DIEU-KHOAN-BO-SUNG.md): điều khoản bổ sung theo Điều 7 GPL-3 (bản sửa đổi phải ghi rõ, không dùng tên và thương hiệu HOLO, bồi hoàn).
- [SECURITY.md](SECURITY.md): cơ chế bảo mật và cách báo lỗ hổng (báo riêng, không mở issue công khai).

The additional terms under GPLv3 section 7 in `DIEU-KHOAN-BO-SUNG.md` apply to this program and all modified versions.
