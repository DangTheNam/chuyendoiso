# Số hóa bán lẻ

Ứng dụng web tĩnh, có thể triển khai từ GitHub lên Vercel. Đăng ký/đăng nhập dùng Supabase Auth; dữ liệu mỗi tài khoản nằm trong một bản ghi JSONB và được bảo vệ bằng Row Level Security. Mỗi tài khoản hiện có một bộ dữ liệu riêng.

## Thiết lập Supabase

1. Tạo dự án Supabase và chạy `supabase-schema.sql` trong **SQL Editor**.
2. Trong **Authentication → Providers → Email**, tắt **Confirm email** để tài khoản tên đăng nhập hoạt động ngay, không cần hộp thư. Ứng dụng tạo email nội bộ kết thúc bằng `.invalid`; người dùng chỉ nhập tên đăng nhập và mật khẩu.
3. Trong **Edge Functions → Create new edge function**, tạo function tên **store-api**, thay nội dung `index.ts` bằng mã trong `supabase/functions/store-api/index.ts`, giữ JWT verification bật rồi Deploy. Hoặc từ thư mục dự án, chạy `supabase functions deploy store-api`.
4. Điền **Project URL** và khóa **anon/public** từ **Project Settings → API** vào `supabase-config.js`, rồi commit/push lên GitHub để Vercel triển khai.
5. Mở trang Vercel và đăng ký tài khoản. Nếu ứng dụng tìm thấy dữ liệu cũ trên trình duyệt, xác nhận khi được hỏi để tải dữ liệu lên cloud.

Trong màn hình Edge Function như ảnh, tên hàm cần nhập là `store-api`. Hàm này chỉ có hai hành động `load` và `save`, lấy danh tính từ JWT đăng nhập và dùng chính quyền RLS của người dùng.

Tên đăng nhập dài 3–32 ký tự, dùng chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang. Tài khoản cũ đã tạo bằng email vẫn có thể đăng nhập bằng email ở ô tên đăng nhập.

Chỉ dùng khóa anon/public trên trình duyệt; tuyệt đối không đưa `service_role` key vào ứng dụng hoặc Edge Function. Edge Function dùng JWT người dùng để xác thực và RLS để giới hạn dữ liệu.

## Dữ liệu

- Trang **Sản phẩm → Tải sản phẩm** nhận CSV có các cột `name`, `price`; hỗ trợ thêm `id`, `category`, `cost`, `stock`, `minStock`, `unit`.
- Tải CSV khách hàng để khách hàng có thể chọn khi lập hóa đơn.
- Báo cáo xuất workbook `.xlsx` gồm tổng quan, giao dịch, danh mục và sản phẩm.
- CSV giao dịch có `CustomerID`, `Category`, `ItemPurchased`, `Amount` và các cột tùy chọn khác được nhận diện tự động.

Dữ liệu trong workbook được tạo ngay trên trình duyệt; báo cáo chỉ chứa các đơn vị tiền có trong tệp nguồn nếu tệp không khai báo tiền tệ.
