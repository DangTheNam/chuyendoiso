# Số hóa bán lẻ

Ứng dụng web tĩnh, có thể triển khai từ GitHub lên Vercel. Đăng ký/đăng nhập dùng Supabase Auth; dữ liệu mỗi tài khoản nằm trong một bản ghi JSONB và được bảo vệ bằng Row Level Security. Mỗi tài khoản hiện có một bộ dữ liệu riêng.

## Thiết lập Supabase

1. Tạo dự án Supabase và chạy (hoặc chạy lại để cập nhật) `supabase-schema.sql` trong **SQL Editor**.
2. Giữ **Authentication → Providers → Email** bật. `store-signup` đánh dấu tài khoản đã xác nhận ở phía server, nên không gửi email xác nhận.
3. Tạo Edge Function **store-api**, dán `supabase/functions/store-api/index.ts`, giữ JWT verification bật rồi Deploy. Có thể dùng CLI: `supabase functions deploy store-api`.
4. Tạo Edge Function **store-signup**, dán `supabase/functions/store-signup/index.ts`, tắt JWT verification riêng cho function này rồi Deploy. Đây là endpoint đăng ký công khai; nó chỉ tạo tài khoản, giới hạn 10 lần/giờ theo địa chỉ IP và không cho truy cập dữ liệu cửa hàng. CLI: `supabase functions deploy store-signup --no-verify-jwt`. Nếu `SUPABASE_SERVICE_ROLE_KEY` chưa có trong Edge Function Secrets, thêm secret này ở phía Supabase; không đưa key này vào GitHub hoặc trình duyệt.
5. Điền **Project URL** và khóa **anon/public** từ **Project Settings → API** vào `supabase-config.js`, rồi commit/push lên GitHub để Vercel triển khai.
6. Mở trang Vercel và đăng ký bằng tên đăng nhập và mật khẩu.

Tạo hai function với hai tên riêng: `store-api` (JWT verification bật) và `store-signup` (JWT verification tắt). Không thay thế `store-api` bằng mã đăng ký.

Tên đăng nhập dài 3–32 ký tự, dùng chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang. Tài khoản cũ đã tạo bằng email vẫn có thể đăng nhập bằng email ở ô tên đăng nhập.

Chỉ dùng khóa anon/public trên trình duyệt. `service_role` chỉ được dùng phía máy chủ trong Secrets của `store-signup`; tuyệt đối không đưa khóa này vào ứng dụng trình duyệt hoặc GitHub. `store-api` xác thực JWT và dùng RLS để giới hạn dữ liệu.

## Dữ liệu

- Trang **Sản phẩm → Tải sản phẩm** nhận CSV có các cột `name`, `price`; hỗ trợ thêm `id`, `category`, `cost`, `stock`, `minStock`, `unit`.
- Tải CSV khách hàng để khách hàng có thể chọn khi lập hóa đơn.
- Menu **Sản phẩm & kho** gộp danh mục, giá/tồn, nhập hàng, cảnh báo và lịch sử nhập kho trên cùng một trang.
- Báo cáo xuất một sheet Excel hoàn toàn bằng tiếng Việt theo mẫu gồm `Chỉ số`, `Giá trị`, `Sản phẩm bán chạy`, `Xu hướng mua hàng`, `Doanh thu theo tháng`, `Lợi nhuận`, `Danh mục`. Chỉ ghi doanh thu/lợi nhuận khi dữ liệu ngày/tháng và giá vốn có sẵn; trường thiếu dữ liệu được ghi chú thay vì tự tạo số.
- CSV giao dịch có `CustomerID`, `Category`, `ItemPurchased`, `Amount` và các cột tùy chọn khác được nhận diện tự động.
- Tệp Excel bán hàng có sheet chứa `Year`, `MONTH`, `Item_Name`, `SKU`, `ITEM TYPE`, `Unit_Price`, `Unit_Cost`, `Revenue`, `Profit`, `Payment_Method` được tự nhận dạng; giữ số liệu tháng, giá vốn, phương thức thanh toán và dấu mô phỏng từ sheet Readme.
- CSV Retail/Warehouse có `YEAR`, `MONTH`, `ITEM CODE`, `ITEM DESCRIPTION`, `RETAIL SALES`, `RETAIL TRANSFERS`, `WAREHOUSE SALES` được tự nhận dạng; báo cáo số lượng theo kỳ/sản phẩm/nhà cung cấp. Tệp này không có giá bán hay tồn cuối kỳ nên không thể tính doanh thu tiền hoặc tồn kho hiện tại.
- Báo cáo hợp nhất hóa đơn và dữ liệu bán hàng theo tháng: doanh thu/lợi nhuận gộp, xếp hạng mặt hàng, xu hướng mua và xuất Excel một trang. Retail/Warehouse chỉ dùng để xếp hạng số lượng lịch sử. Dự báo dùng trung bình trọng số 3 tháng gần nhất khi có dữ liệu liên tiếp; đây là ước tính tham khảo, không phải mô hình machine-learning.
- CSV hóa đơn hỗ trợ `date`, `productId` hoặc `productName`, `qty`, `price` và tùy chọn `unitCost`/`cost`. Hóa đơn thiếu ngày không được gán ngày hiện tại để tránh làm sai xu hướng. Giá vốn được chụp tại thời điểm tạo hóa đơn; hóa đơn cũ chỉ dùng giá vốn hiện tại làm ước tính, còn thiếu giá vốn sẽ không bị tính thành 0.
- Tệp giao dịch mua không có ngày chỉ dùng cho xu hướng danh mục/mùa hàng, không dùng để tính doanh thu theo tháng hoặc dự báo. Dữ liệu Retail/Warehouse chỉ dùng để xếp hạng số lượng lịch sử, không dùng làm doanh thu tiền hay dự báo hiện tại.

Dữ liệu trong workbook được tạo ngay trên trình duyệt. Nếu tệp không có cột tiền tệ, ứng dụng hiển thị giá trị theo định dạng VND; hãy xác nhận đơn vị nguồn trước khi dùng báo cáo thực tế.
