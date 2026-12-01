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
- Báo cáo xuất workbook `.xlsx` gồm tổng quan, giao dịch, danh mục và sản phẩm.
- CSV giao dịch có `CustomerID`, `Category`, `ItemPurchased`, `Amount` và các cột tùy chọn khác được nhận diện tự động.
- CSV Retail/Warehouse có `YEAR`, `MONTH`, `ITEM CODE`, `ITEM DESCRIPTION`, `RETAIL SALES`, `RETAIL TRANSFERS`, `WAREHOUSE SALES` được tự nhận dạng; báo cáo số lượng theo kỳ/sản phẩm/nhà cung cấp. Tệp này không có giá bán hay tồn cuối kỳ nên không thể tính doanh thu tiền hoặc tồn kho hiện tại.

Dữ liệu trong workbook được tạo ngay trên trình duyệt; báo cáo chỉ chứa các đơn vị tiền có trong tệp nguồn nếu tệp không khai báo tiền tệ.
