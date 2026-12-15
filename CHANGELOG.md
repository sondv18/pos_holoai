# Nhật ký thay đổi

## 2.0.0 — 2026-12-15 (chế độ máy chủ + giao diện điện thoại)
- Chế độ máy chủ (`POS_MODE=server`): cài lên VPS bằng Docker + Caddy (HTTPS tự động), truy cập qua Internet bằng trình duyệt. Script cài một lệnh `deploy/install.sh`; image `ghcr.io/sondv18/pos_holoai`.
- Bảo mật khi mở ra Internet: tên miền được phép, cookie Secure + HSTS, mã khởi tạo cửa hàng lần đầu, khóa tạm đăng nhập sai theo IP, nhật ký đăng nhập thành công/thất bại kèm IP, tắt API launcher.
- Giao diện điện thoại: thanh trên + menu trượt, thanh điều hướng dưới (Tổng quan, Đơn bán, Tồn kho, Báo cáo), bảng hiển thị dạng thẻ, ô số liệu 2–3 cột. Cài lên màn hình chính như ứng dụng (PWA).
- Sao lưu ngoài trên máy chủ cấu hình cố định (`POS_EXTERNAL_BACKUP_DIR`).
- Bản cài Windows vẫn chạy như 1.x; nâng cấp giữ nguyên dữ liệu.

## 1.0.0 — 2026-12-15 (bản ổn định: chạy trên một máy)
- Đóng gói bản 0.1.0 thành bản ổn định 1.x. Dòng 1.x chỉ sửa lỗi, phát triển tiếp trên nhánh `release/1.x`.
- CI tự tạo GitHub Release (bộ cài + bản portable) khi đẩy tag `v*`.

## 0.1.0 — 2026-12-14 (bản đầu tiên)
- Bán hàng nhiều đơn tạm, quét mã vạch, tìm không dấu, phím tắt, đơn vị quy đổi, bán số lẻ.
- Thanh toán tiền mặt/chuyển khoản VietQR/thẻ/kết hợp/ghi nợ; ca làm việc bắt buộc.
- Phân quyền 3 vai trò, hạn mức giảm giá, duyệt bằng PIN.
- Kho: nhập hàng, giá vốn bình quân, kiểm kê, xuất hủy, thẻ kho; nhập sản phẩm từ Excel.
- Công nợ khách hàng, báo cáo, xuất Excel/CSV.
- In hóa đơn 58/80mm, in tem mã vạch; sao lưu tự động/mã hóa/khôi phục.
- Launcher C# khay hệ thống, bộ cài NSIS theo người dùng, bản portable.
