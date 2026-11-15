import Link from 'next/link';
import Image from 'next/image';
export default function Story() {
  return (
    <div className="page prose">
      <div className="page-header">
        <span className="section-kicker">Từ vườn đến bếp</span>
        <h1>Một mùa lành bắt đầu từ đất.</h1>
        <p>
          Đất đỏ bazan, những sườn đồi và bàn tay người trồng là cảm hứng cho Tây Nguyên Harvest.
        </p>
      </div>
      <Image
        src="/images/hero.jpg"
        width={1200}
        height={750}
        alt="Giỏ thu hoạch nông sản — ảnh stock minh họa"
        style={{ width: '100%', height: 'auto', borderRadius: 9 }}
      />
      <h2>Biết món ăn đến từ đâu</h2>
      <p>
        Mỗi sản phẩm có một trang hành trình công khai. Bạn có thể đọc cách trồng, thu hoạch, chế
        biến và bảo quản, hoặc quét mã QR để mở lại bất cứ lúc nào.
      </p>
      <h2>Gần người làm vườn hơn</h2>
      <p>
        Hồ sơ nhà vườn và câu hỏi riêng giúp minh họa một chuỗi kết nối rõ ràng hơn giữa người mua
        và người sản xuất. Sản phẩm do nhà vườn đề xuất cần được quản trị viên phê duyệt.
      </p>
      <div className="notice warning">
        Đây là đồ án lớp học. Nhà vườn, giá và mùa vụ là dữ liệu hư cấu; hình ảnh là ảnh stock minh
        họa. Không có chứng nhận hữu cơ được xác minh, không có giao dịch hay giao hàng thật.
      </div>
      <Link className="button" href="/#san-pham">
        Khám phá mùa vụ
      </Link>
    </div>
  );
}
