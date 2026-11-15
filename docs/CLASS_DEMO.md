# Kịch bản trình bày lớp — 5–7 phút

## 1. Giới thiệu (45 giây)

“Đây là Tây Nguyên Harvest, một đồ án thương mại điện tử nông sản bằng Next.js và Supabase. Giao diện ưu tiên tiếng Việt, dùng font Be Vietnam Pro, màu xanh rừng và nền kem. Logo kết hợp núi, lá và hạt cà phê được tạo riêng. Có 12 sản phẩm, 6 danh mục và 24 quy cách theo khối lượng cố định. Ảnh có nguồn và giấy phép; nhà vườn là nhân vật hư cấu.”

## 2. Từ vườn đến giỏ (90 giây)

- Tại trang chủ, tìm “ca phe” không dấu; thấy sản phẩm cà phê.
- Thử bộ lọc Bơ, rồi mở Bơ 034. Chọn gói 1 kg hoặc 2 kg.
- Mở “Hành trình & in QR”; giới thiệu bốn bước trồng, thu hoạch, chế biến và bảo quản. Liên kết có thể bấm trên cùng thiết bị. QR chỉ chứa URL công khai.
- Thêm vào giỏ. “Bước này không giữ hàng. Nhiều khách vẫn có thể thêm cùng sản phẩm cuối.”

## 3. Giao nhận & đơn hàng (90 giây)

- Mở giỏ, nhập dữ liệu giả. Chọn nhận tại điểm và bấm tính phí để xem tổng tính trên máy chủ.
- Thử giao tiêu chuẩn với hàng tươi: hệ thống từ chối và giải thích. Chọn lại nhận tại điểm.
- Chọn online và xác nhận. Nếu chưa kết nối Supabase, chỉ rõ nhãn **trình mô phỏng**, không gọi đây là VNPAY.
- Ở trang đơn, mô phỏng thành công rồi hủy đơn chưa giao. Chỉ ra trạng thái thanh toán và giao nhận là hai trạng thái khác nhau.
- Nếu đã cấu hình Supabase/VNPAY sandbox và đã kiểm thử trước, mới trình diễn luồng sandbox thực. Không dùng tiền hay dữ liệu thanh toán thật.

## 4. Tồn kho & bảo mật (90 giây)

“Với chế độ Supabase, checkout là một transaction PostgreSQL. Nó khóa các dòng kho theo thứ tự, đọc giá và tính phí từ dữ liệu tin cậy. Đơn thắng nhận đủ hàng; đơn thua nhận thông báo từng sản phẩm và giữ nguyên giỏ.”

- Trình bày kết quả `npm run test:db`: 12 checkout đồng thời cho gói cuối, chỉ một đơn được nhận.
- Cho thấy kiểm thử retry cùng mã không tạo đơn mới; callback trùng không trừ kho hai lần.
- Giải thích online giữ hàng 15 phút; hết hạn giải phóng. Tiền báo thành công quá muộn chuyển sang cần đối soát, không tự lấy lại hàng đã giải phóng.
- Giải thích RLS chặn đọc đơn/câu hỏi người khác và chặn tự cấp quyền admin.

## 5. Góc nhà vườn & quản trị (60 giây, khi đã cấu hình Auth)

- Dùng các tài khoản đã được người quản lý cấp quyền, không có mật khẩu mặc định.
- Nhà vườn gửi bản nháp và ảnh riêng tư. Quản trị duyệt, nhập tồn kho và thay đổi giá.
- Nhà vườn trả lời câu hỏi riêng của khách. Hệ thống vận hành checkout tập trung, không chi trả nhà vườn.
- Nếu chưa cấu hình, trình bày migration và kết quả kiểm thử thay vì giả vờ đã đăng nhập.

## 6. Kết thúc (30 giây)

“Tồn kho và phân quyền đã được kiểm thử bằng PostgreSQL cục bộ. Các dịch vụ Auth email, Storage HTTP và cổng VNPAY sandbox cần cấu hình và kiểm thử đầu cuối riêng. Đồ án không bật thanh toán thật và chưa được đẩy lên GitHub hoặc triển khai.”
