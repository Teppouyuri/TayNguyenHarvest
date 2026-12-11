import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Giới thiệu Việt Nam',
  description:
    'Tìm hiểu Việt Nam qua cảnh sắc, văn hóa, ẩm thực và những mùa nông sản, từ đồng bằng đến cao nguyên Tây Nguyên.',
};

export default function VietnamPage() {
  return (
    <article className="page prose">
      <nav className="breadcrumbs" aria-label="Đường dẫn">
        <Link href="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Việt Nam</span>
      </nav>
      <header className="page-header">
        <span className="section-kicker">Đất nước và con người</span>
        <h1>Việt Nam, những miền đất đầy hương vị.</h1>
        <p>
          Từ những thửa ruộng bậc thang phía Bắc, dải đất miền Trung bên biển đến những dòng sông
          miền Nam, Việt Nam mang trong mình nhiều cảnh sắc và nhịp sống. Mỗi vùng đất có một câu
          chuyện riêng, được kể qua con người, nếp nhà và những món ăn thân thuộc.
        </p>
      </header>

      <section aria-labelledby="canh-sac">
        <h2 id="canh-sac">Một đất nước, nhiều cảnh sắc</h2>
        <p>
          Nằm ở Đông Nam Á, Việt Nam có thủ đô là Hà Nội. Núi rừng, đồng bằng, cao nguyên và bờ biển
          tạo nên những không gian sống đa dạng. Từ vịnh Hạ Long, phố cổ Hội An đến đồng bằng sông
          Cửu Long, mỗi nơi gợi một cách khám phá đất nước.
        </p>
        <p>
          Khí hậu và địa hình khác nhau giữa các vùng cũng đem đến những mùa thu hoạch khác nhau:
          lúa ở đồng bằng, chè trên đồi, cà phê ở cao nguyên và trái cây trong những miệt vườn
          phương Nam.
        </p>
      </section>

      <section aria-labelledby="van-hoa">
        <h2 id="van-hoa">Văn hóa trong những điều gần gũi</h2>
        <p>
          Văn hóa Việt Nam được vun đắp bởi nhiều cộng đồng dân tộc, với ngôn ngữ, nghề thủ công, lễ
          hội và phong tục riêng. Tết Nguyên đán là dịp nhiều gia đình sum họp, tưởng nhớ tổ tiên và
          gửi nhau lời chúc cho một năm mới an lành.
        </p>
        <p>
          Bên cạnh những di sản và lễ hội, nét văn hóa ấy còn hiện diện trong một phiên chợ sớm, lời
          mời uống trà hay bữa cơm có nhiều thế hệ cùng ngồi lại.
        </p>
      </section>

      <section aria-labelledby="am-thuc">
        <h2 id="am-thuc">Hiểu một vùng đất qua bữa ăn</h2>
        <p>
          Phở, bánh mì, bún bò Huế hay bánh xèo là những hương vị quen thuộc của ẩm thực Việt Nam.
          Gạo, rau thơm, gia vị và nguyên liệu địa phương được kết hợp theo nhiều cách, phản ánh
          thói quen ăn uống của từng vùng.
        </p>
        <p>
          Một bữa cơm nhà cũng kể câu chuyện ấy: bát canh, đĩa rau, món kho và chén nước chấm được
          sẻ chia. Theo mùa mà chọn nguyên liệu là cách để cảm nhận rõ hơn hương vị của đất và công
          sức người trồng.
        </p>
      </section>

      <section aria-labelledby="tay-nguyen">
        <h2 id="tay-nguyen">Ghé Tây Nguyên, gặp mùa trên đất đỏ</h2>
        <p>
          Trong bức tranh nông nghiệp Việt Nam, Tây Nguyên gợi nhớ đến những vùng đất đỏ bazan, vườn
          cà phê, hồ tiêu và cây ăn trái. Văn hóa cồng chiêng cùng đời sống của các cộng đồng địa
          phương làm nên bản sắc riêng của miền cao nguyên.
        </p>
        <p>
          Đó cũng là cảm hứng cho Tây Nguyên Harvest: đưa câu chuyện về nông sản và người làm vườn
          đến gần hơn với căn bếp. Từ việc tìm hiểu một vùng đất, bạn có thể tiếp tục khám phá những
          sản phẩm và hành trình mùa vụ được giới thiệu trên trang.
        </p>
        <div className="order-actions">
          <Link href="/#san-pham" className="button">
            Khám phá nông sản
          </Link>
          <Link href="/cau-chuyen" className="button secondary">
            Câu chuyện của chúng tôi
          </Link>
        </div>
      </section>
    </article>
  );
}
