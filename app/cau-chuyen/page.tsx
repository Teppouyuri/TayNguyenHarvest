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
      <section id="sau-rieng-tay-nguyen" className="prose-durian">
        <span className="section-kicker">Cây trồng bản địa nổi bật</span>
        <h2>Cây sầu riêng Tây Nguyên — đặc sản đất đỏ bazan</h2>
        <p>
          Trong những năm gần đây, Tây Nguyên — đặc biệt là các vùng Krông Pắk, Cư M’gar (Đắk Lắk),
          Đắk Nông, Gia Lai và Lâm Đồng — đã trở thành một trong những thủ phủ sầu riêng lớn nhất cả
          nước. Nhờ tầng đất đỏ bazan sâu, tơi xốp và giàu khoáng chất kết hợp với khí hậu cao
          nguyên ôn hòa ở độ cao 400–800 m, cây sầu riêng sinh trưởng khỏe mạnh và cho chất lượng
          trái rất đồng đều.
        </p>
        <Image
          src="/images/durian.jpg"
          width={1200}
          height={750}
          alt="Sầu riêng Tây Nguyên chín cây — ảnh stock minh họa"
          style={{ width: '100%', height: 'auto', borderRadius: 9, margin: '18px 0' }}
        />
        <h3>Thổ nhưỡng, khí hậu và mùa thu hoạch</h3>
        <p>
          Biên độ nhiệt ngày–đêm rõ rệt của vùng cao nguyên giúp trái sầu riêng tích lũy đường tự
          nhiên chậm và sâu, tạo nên múi cơm vàng ráo, béo bùi nhưng không ngấy. Cây thường mất 4–6
          năm chăm sóc trước khi bước vào giai đoạn thu hoạch ổn định. Hoa nở rộ vào những tháng đầu
          năm và chính vụ thu hoạch kéo dài từ khoảng tháng 7 đến tháng 10 — nối tiếp mùa sầu riêng
          miền Tây, giúp người tiêu dùng thưởng thức trái tươi gần như quanh năm.
        </p>
        <h3>Hai giống sầu riêng tiêu biểu tại Tây Nguyên</h3>
        <div className="durian-varieties">
          <div className="durian-variety-card">
            <h4>Sầu riêng Ri6</h4>
            <p>
              Nổi tiếng với cơm vàng đậm, hạt lép, ráo tay và hương thơm nồng đặc trưng. Vị ngọt béo
              hài hòa khiến Ri6 luôn là lựa chọn quen thuộc của người yêu sầu riêng truyền thống.
            </p>
            <Link href="/san-pham/sau-rieng-ri6" className="text-link">
              Xem Sầu riêng Ri6
            </Link>
          </div>
          <div className="durian-variety-card">
            <h4>Sầu riêng Dona (Monthong)</h4>
            <p>
              Múi lớn, cơm dày màu vàng nhạt, ít xơ và vị ngọt thanh dịu. Nhờ thịt chắc và dễ bảo
              quản, Dona được ưa chuộng cả khi thưởng thức tươi lẫn đóng gói gửi đi xa.
            </p>
            <Link href="/san-pham/sau-rieng-dona" className="text-link">
              Xem Sầu riêng Dona
            </Link>
          </div>
        </div>
        <h3>Chăm sóc vườn theo hướng bền vững</h3>
        <p>
          Nhiều nhà vườn tại Tây Nguyên kết hợp trồng xen canh với cà phê hoặc hồ tiêu để che bóng
          và giữ ẩm đất, kết hợp tỉa cành tạo tán, tưới tiết kiệm và ghi chép nhật ký chăm sóc theo
          từng lô trái. Mỗi trái sầu riêng khi thu hoạch đều được kiểm tra độ già tự nhiên để giữ
          trọn hương vị khi đến tay người thưởng thức.
        </p>
      </section>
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
