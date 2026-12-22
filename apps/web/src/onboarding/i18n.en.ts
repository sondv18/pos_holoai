// SPDX-License-Identifier: GPL-3.0-or-later
// Bản dịch tiếng Anh của module Hướng dẫn. Khóa = câu tiếng Việt gốc (như packages/shared/src/i18n/en).
// Để riêng trong module để chép sang app HOLO khác chỉ cần chép cả thư mục onboarding/.
const en: Record<string, string> = {
  // Giao diện chung
  'Hướng dẫn': 'Guide',
  'Hướng dẫn màn này': 'Guide for this screen',
  'Tiếp': 'Next',
  'Trước': 'Back',
  'Xong': 'Done',
  'Đóng': 'Close',
  'Bước {current}/{total}': 'Step {current}/{total}',
  'Xem': 'Start',
  'Xem lại': 'Replay',
  'Đã xem': 'Viewed',
  'Có cập nhật': 'Updated',
  'Mới': 'New',
  'Tất cả hướng dẫn': 'All guides',
  'Hướng dẫn từng bước': 'Step-by-step guides',
  'Bấm "Xem" để được chỉ từng bước ngay trên màn hình. Chỉ liệt kê các màn tài khoản của bạn được dùng.':
    'Click "Start" for an on-screen walkthrough. Only screens your account can use are listed.',
  'Hiện lại hướng dẫn cho người mới': 'Show beginner guides again',
  'Đã bật lại hướng dẫn cho người mới.': 'Beginner guides are back on.',
  'Bật hướng dẫn và mẹo trên màn hình': 'Show on-screen guides and tips',
  'Tắt thì không tự hiện hướng dẫn, ẩn nút ❓ và danh sách việc cần làm. Lưu riêng trên máy này cho tài khoản của bạn.':
    'When off, guides no longer start on their own and the ❓ button and to-do list are hidden. Saved on this device for your account.',
  'Hướng dẫn đang tắt. Bật lại để dùng nút ❓ và danh sách việc cần làm.': 'Guides are turned off. Turn them on to use the ❓ button and the to-do list.',
  'Hướng dẫn đã bị tắt khi đóng gói phần mềm.': 'Guides were disabled when this build was made.',
  'Hướng dẫn nhanh (văn bản)': 'Quick guide (text)',
  'Bản hướng dẫn dạng chữ hiện có bằng tiếng Việt.': 'The text guide is currently available in Vietnamese only.',
  'Không mở được hướng dẫn trên màn này.': 'Could not open the guide on this screen.',
  'Màn này chưa có hướng dẫn từng bước. Xem tất cả hướng dẫn?': 'This screen has no walkthrough yet. See all guides?',
  // Checklist
  'Việc cần làm để bắt đầu': 'Getting started',
  'Bấm một việc để được hướng dẫn từng bước.': 'Click a task for a step-by-step walkthrough.',
  '{done}/{total} việc': '{done}/{total} tasks',
  'Thu gọn': 'Collapse',
  'Mở rộng': 'Expand',
  'Ẩn': 'Hide',
  'Hiện danh sách việc cần làm': 'Show the to-do list',
  'Đã ẩn danh sách việc cần làm. Mở lại ở trang Hướng dẫn.': 'To-do list hidden. Reopen it from the Guide page.',
  'Tuyệt vời! Bạn đã hoàn thành các bước bắt đầu.': 'Great! You have finished getting started.',
  'Điền thông tin cửa hàng': 'Fill in store details',
  'Thêm sản phẩm đầu tiên': 'Add your first product',
  'Nhập hàng vào kho': 'Receive stock',
  'Bán đơn hàng đầu tiên': 'Make your first sale',
  'In hóa đơn': 'Print a receipt',
  'Xem báo cáo': 'View reports',
  // Tour: Chào mừng
  'Chào mừng đến HOLO POS': 'Welcome to HOLO POS',
  'Làm quen menu, màn bán hàng và danh sách việc cần làm.': 'Get to know the menu, the sales screen and the to-do list.',
  'Hướng dẫn sẽ đi lần lượt qua các màn chính. Bấm "Tiếp" để xem, "Bỏ qua" để dừng; mở lại và tiếp tục bất cứ lúc nào ở mục Hướng dẫn.':
    'The guide walks you through the main screens in order. Click "Next" to continue or "Skip" to stop; reopen it and continue any time from the Guide page.',
  'Menu chính': 'Main menu',
  'Các màn được chia theo nhóm: Bán hàng, Hàng hóa & kho, Quản trị. Bạn chỉ thấy các màn mà tài khoản được phép dùng.':
    'Screens are grouped into Sales, Products & stock and Administration. You only see the screens your account may use.',
  'Màn bán hàng (F1)': 'Sales screen (F1)',
  'Bấm đây hoặc phím F1 ở bất kỳ đâu để vào màn bán hàng.': 'Click here or press F1 anywhere to open the sales screen.',
  'Danh sách 6 việc tự đánh dấu khi bạn làm xong (tính từ dữ liệu cửa hàng). Bấm một việc để được hướng dẫn từng bước.':
    'Six tasks that tick themselves off as you complete them (based on your store data). Click a task for a step-by-step walkthrough.',
  'Cần trợ giúp?': 'Need help?',
  'Nút ❓ ở góc màn hình mở hướng dẫn từ màn đang xem đến hết, hoặc chỉ màn đó. Trang Hướng dẫn trong menu cho xem lại toàn bộ hoặc tiếp tục từ chỗ dừng.':
    'The ❓ button in the corner runs the guide from the current screen to the end, or for that screen only. The Guide page in the menu lets you replay everything or continue where you left off.',
  // Tour: Bán hàng
  'Bán hàng': 'Sales',
  'Tìm hàng, chọn khách, nhiều đơn cùng lúc, thanh toán và in lại.': 'Find products, pick customers, handle several orders, check out and reprint.',
  'Mở ca trước khi bán': 'Open a shift before selling',
  'Nhập tiền mặt đang có trong két rồi bấm "Mở ca". Hướng dẫn sẽ tự đi tiếp khi ca đã mở.':
    'Enter the cash currently in the drawer and click "Open shift". The guide continues once the shift is open.',
  'Tìm hàng (F3)': 'Find products (F3)',
  'Quét mã vạch hoặc gõ tên, mã hàng (không cần dấu) rồi Enter để thêm vào đơn. Phím F3 đưa con trỏ về ô này.':
    'Scan a barcode or type a name or SKU (accents optional), then press Enter to add it. F3 jumps back to this box.',
  'Nhiều đơn cùng lúc (F2)': 'Several orders at once (F2)',
  'Mỗi tab là một đơn đang bán dở. F2 tạo đơn mới, Ctrl+Tab chuyển đơn: khách chưa trả xong vẫn phục vụ được khách khác.':
    'Each tab is an open order. F2 starts a new one and Ctrl+Tab switches between them, so you can serve another customer while one is still paying.',
  'Giỏ hàng': 'Cart',
  'Sửa số lượng (+/-), bấm vào đơn giá để giảm giá hoặc sửa giá dòng. Mũi tên ↑↓ chọn dòng, Delete xóa dòng.':
    'Change quantities (+/-) and click a unit price to discount or change it. ↑↓ select a line, Delete removes it.',
  'Chọn khách (F4)': 'Pick a customer (F4)',
  'Gắn khách để tích lũy, bán giá sỉ hoặc ghi nợ. Không chọn = khách lẻ.': 'Attach a customer for wholesale prices or selling on credit. None = walk-in customer.',
  'Tổng tiền và giảm giá đơn (F8)': 'Total and order discount (F8)',
  'Kiểm tra số tiền khách cần trả. F8 giảm giá cả đơn; vượt hạn mức sẽ cần quản lý nhập PIN.':
    'Check the amount due. F8 discounts the whole order; going over your limit needs a manager PIN.',
  'Thanh toán (F9)': 'Check out (F9)',
  'Tiền mặt (tự tính tiền thừa), chuyển khoản VietQR, thẻ, kết hợp hoặc ghi nợ. Thanh toán xong hóa đơn được in.':
    'Cash (change is calculated), VietQR bank transfer, card, mixed or on credit. The receipt prints after payment.',
  'In lại đơn trước (F10)': 'Reprint last receipt (F10)',
  'Khách cần thêm một bản hóa đơn? Bấm đây hoặc F10.': 'Customer needs another copy? Click here or press F10.',
  'Phím tắt': 'Keyboard shortcuts',
  'Các phím tắt luôn hiện ở đây. Thuộc vài phím là bán nhanh hơn nhiều.': 'Shortcuts are always shown here. Learning a few makes selling much faster.',
  // Tour: Sản phẩm
  'Sản phẩm': 'Products',
  'Thêm sản phẩm, đơn vị quy đổi, mã vạch, nhập từ Excel.': 'Add products, conversion units, barcodes, import from Excel.',
  'Sản phẩm, danh mục, đơn vị': 'Products, categories, units',
  'Ba thẻ để quản lý danh sách sản phẩm, nhóm hàng (danh mục) và đơn vị tính (Lon, Kg, Thùng...).':
    'Three tabs to manage products, categories and units of measure (can, kg, case...).',
  'Tìm và lọc': 'Search and filter',
  'Gõ tên (không dấu), mã hàng hoặc quét mã vạch; lọc theo danh mục, đang bán hoặc ngừng bán.':
    'Type a name (accents optional) or SKU, or scan a barcode; filter by category, active or inactive.',
  'Nhập nhiều sản phẩm từ Excel': 'Import many products from Excel',
  'Tải file mẫu, điền danh sách hàng, xem trước rồi nhập một lần.': 'Download the template, fill in your products, preview and import them in one go.',
  'Thêm sản phẩm': 'Add product',
  'Bấm "Thêm sản phẩm" để mở form. Hướng dẫn sẽ tự đi tiếp khi form hiện ra.': 'Click "Add product" to open the form. The guide continues once the form appears.',
  'Thông tin sản phẩm': 'Product details',
  'Nhập tên, đơn vị cơ bản và giá bán lẻ. Có thể thêm đơn vị quy đổi (Lốc = 6 Lon), mỗi đơn vị một mã vạch, giá sỉ. Bấm Lưu khi xong.':
    'Enter the name, base unit and retail price. You can add conversion units (pack = 6 cans), each with its own barcode and wholesale price. Click Save when done.',
  // Tour: Kho
  'Nhập hàng và tồn kho': 'Receiving and stock',
  'Tạo phiếu nhập, xác nhận nhập kho, xem tồn và hàng sắp hết.': 'Create goods receipts, confirm them, check stock and items running out.',
  'Tạo phiếu nhập': 'New goods receipt',
  'Mỗi lần nhập hàng từ nhà cung cấp tạo một phiếu: chọn hàng, số lượng, giá nhập rồi "Xác nhận nhập kho". Giá vốn tự tính bình quân.':
    'Create a receipt for each delivery: pick products, quantities and purchase prices, then "Confirm receipt". Average cost is calculated for you.',
  'Danh sách phiếu nhập': 'Goods receipts',
  'Phiếu nháp có thể sửa tiếp; phiếu đã nhập kho không sửa được, chỉ hủy (tồn kho được trả lại).':
    'Drafts can still be edited; confirmed receipts cannot, only cancelled (stock is reversed).',
  'Tồn kho': 'Stock',
  'Số mặt hàng, giá trị tồn theo giá vốn và số hàng đã hết hoặc âm.': 'Number of items, stock value at cost and items that are out or negative.',
  'Hàng sắp hết': 'Running low',
  'Đánh dấu "Chỉ hàng hết / âm" để biết cần nhập gì. Bấm vào một dòng để xem thẻ kho (lịch sử nhập, xuất).':
    'Tick "Only out / negative" to see what to reorder. Click a row to open its stock card (in/out history).',
  // Tour: Báo cáo
  'Báo cáo': 'Reports',
  'Doanh thu, lãi gộp, công nợ, đơn hủy; xuất Excel.': 'Revenue, gross profit, debts, voided orders; export to Excel.',
  'Các loại báo cáo': 'Report types',
  'Doanh thu và lãi gộp, công nợ khách hàng, đơn hủy.': 'Revenue and gross profit, customer debts, voided orders.',
  'Khoảng ngày và cách nhóm': 'Date range and grouping',
  'Chọn hôm nay, tuần, tháng hoặc khoảng tùy ý; nhóm theo ngày, sản phẩm, danh mục, thu ngân hoặc hình thức thanh toán.':
    'Choose today, this week, this month or any range; group by day, product, category, cashier or payment method.',
  'Số liệu tổng': 'Totals',
  'Doanh thu thuần, lãi gộp, bán ghi nợ và đơn hủy trong khoảng đã chọn.': 'Net revenue, gross profit, credit sales and voided orders in the selected range.',
  'Xuất Excel / CSV': 'Export to Excel / CSV',
  'Tải báo cáo về máy để gửi kế toán hoặc lưu trữ.': 'Download the report to send to your accountant or keep on file.',
  // Tour: Thông tin cửa hàng, In
  'Thông tin cửa hàng': 'Store details',
  'Tên, số điện thoại, địa chỉ in trên hóa đơn.': 'Name, phone and address printed on receipts.',
  'Điền số điện thoại, địa chỉ, mã số thuế và lời chào cuối hóa đơn. Các thông tin này được in trên hóa đơn.':
    'Fill in the phone number, address, tax code and receipt footer. They are printed on receipts.',
  'Lưu cài đặt': 'Save settings',
  'Bấm "Lưu cài đặt" sau khi sửa. Việc này trong danh sách tự đánh dấu xong khi đã có số điện thoại hoặc địa chỉ.':
    'Click "Save settings" after editing. This task ticks itself off once a phone number or address is saved.',
  'Khổ giấy, in im lặng, in lại hóa đơn đã bán.': 'Paper width, silent printing, reprinting past receipts.',
  'Cài đặt in': 'Print settings',
  'Chọn khổ giấy 80 mm hoặc 58 mm. Bật "In im lặng" để in thẳng ra máy in mặc định, không hiện hộp thoại.':
    'Choose 80 mm or 58 mm paper. Turn on silent printing to print straight to the default printer without a dialog.',
  'In lại hóa đơn đã bán': 'Reprint past receipts',
  'Bấm vào một đơn để xem chi tiết và in lại. Ở màn bán hàng, F10 in lại đơn vừa bán.': 'Click an order to see it and print it again. On the sales screen, F10 reprints the last sale.',
  // Tour: Có gì mới
  'Có gì mới ở phiên bản 2.0.2': "What's new in version 2.0.2",
  'Tiếng Anh, tùy chỉnh giao diện, số phiên bản ở cuối trang.': 'English interface, appearance settings, version number in the footer.',
  'HOLO POS vừa được cập nhật. Xem nhanh vài thay đổi đáng chú ý.': 'HOLO POS has just been updated. Here is a quick look at the main changes.',
  'Giao diện tiếng Anh': 'English interface',
  'Đổi ngôn ngữ Tiếng Việt / English ngay tại đây.': 'Switch between Tiếng Việt and English right here.',
  'Tùy chỉnh giao diện': 'Customise the look',
  'Chọn màu chủ đạo, màu menu, chế độ tối và menu ngang hoặc dọc. Lưu riêng trên từng máy.':
    'Choose the accent colour, menu colour, dark mode and a horizontal or vertical menu. Saved per device.',
  'Có gì mới': "What's new",
  // Tour: Khách hàng
  'Khách hàng và công nợ': 'Customers and debts',
  'Khách hàng': 'Customers',
  'Tìm khách, xem sổ công nợ và lịch sử mua, thu nợ, thêm khách mới.':
    'Find customers, view the debt ledger and purchase history, collect debts, add new customers.',
  'Tìm khách': 'Find a customer',
  'Gõ tên, số điện thoại hoặc mã khách (không cần dấu). Đánh dấu "Chỉ khách đang nợ" để xem ai còn nợ.':
    'Type a name, phone number or customer code (accents optional). Tick "Only customers with debt" to see who still owes.',
  'Thêm khách': 'Add customer',
  'Danh sách khách': 'Customer list',
  'Mỗi dòng có nhóm giá, hạn mức nợ và số đang nợ. Bấm một khách để xem chi tiết; hướng dẫn tự đi tiếp khi chi tiết mở ra.':
    'Each row shows the price group, credit limit and current debt. Click a customer to see details; the guide moves on when they open.',
  'Sổ công nợ và thu nợ': 'Debt ledger and collection',
  'Số đang nợ, hạn mức, sổ công nợ từng lần phát sinh và lịch sử mua hàng. Khách trả nợ thì bấm "Thu nợ" và in phiếu thu.':
    'Current debt, credit limit, every ledger entry and the purchase history. When the customer pays, click "Collect debt" and print the receipt.',
  'Tên, số điện thoại, địa chỉ, nhóm giá (lẻ hoặc sỉ); quản lý đặt được hạn mức nợ và nợ đầu kỳ nếu khách đang nợ từ trước.':
    'Name, phone, address, price group (retail or wholesale); managers can set a credit limit and an opening debt if the customer already owes.',
  // Hành trình
  'Hướng dẫn đầy đủ': 'Complete walkthrough',
  'Đi lần lượt qua các màn chính, từ chuẩn bị cửa hàng tới bán hàng và xem báo cáo.':
    'Goes through the main screens in order, from setting up your store to selling and reading reports.',
  'Tổng quan': 'Overview',
  'Cài đặt cửa hàng': 'Store settings',
  'Nhập hàng & kho': 'Receiving & stock',
  'Tiếp: {screen} →': 'Next: {screen} →',
  'Màn {screen}/{screens} · Bước {current}/{total}': 'Screen {screen}/{screens} · Step {current}/{total}',
  'Bỏ qua': 'Skip',
  'Dừng hướng dẫn': 'Stop the guide',
  'Xem toàn bộ từ đầu': 'Start from the beginning',
  'Tiếp tục từ chỗ dừng': 'Continue where you left off',
  'Đang dừng ở: {screen}': 'Stopped at: {screen}',
  'Từ màn này đến hết': 'From this screen to the end',
  'Chỉ màn này': 'This screen only',
  'Hướng dẫn theo từng màn': 'Guides by screen',
  'Xem lại một màn riêng lẻ.': 'Replay a single screen.',
  'Chạy liền mạch qua {n} màn; màn tài khoản của bạn không dùng sẽ tự bỏ qua.': 'Runs through {n} screens in one go; screens your account cannot use are skipped.',
};

export default en;
