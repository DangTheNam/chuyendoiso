# Số hóa bán lẻ

Ứng dụng web tĩnh, có thể triển khai từ GitHub lên Vercel. Đăng ký/đăng nhập dùng Supabase Auth; dữ liệu mỗi tài khoản nằm trong một bản ghi JSONB và được bảo vệ bằng Row Level Security. Mỗi tài khoản hiện có một bộ dữ liệu riêng.

## Thiết lập Supabase

1. Tạo dự án Supabase và chạy `supabase-schema.sql` trong **SQL Editor**.
2. Bật Email trong **Authentication → Providers**. Nếu bật xác nhận email, cấu hình Site URL và Redirect URLs cho domain Vercel.
3. Điền **Project URL** và khóa **anon/public** từ **Project Settings → API** vào `supabase-config.js`, rồi commit/push lên GitHub để Vercel triển khai.
4. Mở trang Vercel và đăng ký tài khoản. Nếu ứng dụng tìm thấy dữ liệu cũ trên trình duyệt, xác nhận khi được hỏi để tải dữ liệu lên cloud.

Chỉ dùng khóa anon/public trên trình duyệt; tuyệt đối không đưa `service_role` key vào ứng dụng.

## Dữ liệu

- Trang **Sản phẩm → Tải sản phẩm** nhận CSV có các cột `name`, `price`; hỗ trợ thêm `id`, `category`, `cost`, `stock`, `minStock`, `unit`.
- Tải CSV khách hàng để khách hàng có thể chọn khi lập hóa đơn.
- Báo cáo xuất workbook `.xlsx` gồm tổng quan, giao dịch, danh mục và sản phẩm.
- CSV giao dịch có `CustomerID`, `Category`, `ItemPurchased`, `Amount` và các cột tùy chọn khác được nhận diện tự động.

Dữ liệu trong workbook được tạo ngay trên trình duyệt; báo cáo chỉ chứa các đơn vị tiền có trong tệp nguồn nếu tệp không khai báo tiền tệ.
