export const categories = [
  'Tất cả',
  'Bơ',
  'Sầu riêng',
  'Chuối',
  'Cà phê',
  'Rau củ',
  'Hồ tiêu',
] as const;
export type Category = (typeof categories)[number];
export type Variant = { id: string; label: string; grams: number; price: number; stock: number };
export type Product = {
  id: string;
  name: string;
  category: Category;
  origin: string;
  farmer: string;
  image: string;
  note: string;
  description: string;
  perishable: boolean;
  variants: Variant[];
};
export const farmers = [
  {
    id: 'vuon-nha-lan',
    name: 'Vườn nhà Lan',
    person: 'Nguyễn Thị Lan',
    location: 'Cư M’gar, Đắk Lắk',
    story:
      'Chăm từng gốc cây trên mảnh vườn đất đỏ, cô Lan chọn cách ghi chép mùa vụ để hiểu khu vườn của mình hơn.',
    crops: 'Bơ, sầu riêng, chuối',
  },
  {
    id: 'doi-ca-phe',
    name: 'Đồi cà phê An',
    person: 'Trần Minh An',
    location: 'Buôn Ma Thuột, Đắk Lắk',
    story:
      'Từ trái chín đến mẻ rang, anh An yêu sự tỉ mỉ trong mỗi bước làm cà phê và chia sẻ câu chuyện ấy với người thưởng thức.',
    crops: 'Cà phê, hồ tiêu',
  },
  {
    id: 'vuon-da-lat',
    name: 'Vườn sớm Đà Lạt',
    person: 'Lê Thu Hà',
    location: 'Đà Lạt, Lâm Đồng',
    story:
      'Những luống rau được theo dõi mỗi ngày và thu hái theo đơn, để bữa cơm bắt đầu từ một điều giản dị: biết rau đến từ đâu.',
    crops: 'Rau củ theo mùa',
  },
];
const rows: [string, string, Category, string, string, string, string, number, number, boolean][] =
  [
    [
      'bo-034',
      'Bơ 034 Đắk Lắk',
      'Bơ',
      'Cư M’gar, Đắk Lắk',
      'vuon-nha-lan',
      'avocado',
      'Dẻo béo, cơm vàng',
      65000,
      1000,
      true,
    ],
    [
      'sau-rieng-ri6',
      'Sầu riêng Ri6',
      'Sầu riêng',
      'Krông Pắk, Đắk Lắk',
      'vuon-nha-lan',
      'durian',
      'Cơm tách sẵn, vị ngọt đậm',
      185000,
      500,
      true,
    ],
    [
      'ca-phe-robusta',
      'Cà phê Robusta rang mộc',
      'Cà phê',
      'Buôn Ma Thuột, Đắk Lắk',
      'doi-ca-phe',
      'coffee',
      'Đậm vị đất đỏ bazan',
      120000,
      500,
      false,
    ],
    [
      'chuoi-laba',
      'Chuối Laba Đà Lạt',
      'Chuối',
      'Đức Trọng, Lâm Đồng',
      'vuon-nha-lan',
      'banana',
      'Thơm dịu, ngọt tự nhiên',
      35000,
      1000,
      true,
    ],
    [
      'bo-booth',
      'Bơ Booth tuyển chọn',
      'Bơ',
      'Cư M’gar, Đắk Lắk',
      'vuon-nha-lan',
      'avocado-booth',
      'Vỏ dày, thịt dẻo mịn',
      75000,
      1000,
      true,
    ],
    [
      'sau-rieng-dona',
      'Sầu riêng Dona',
      'Sầu riêng',
      'Krông Pắk, Đắk Lắk',
      'vuon-nha-lan',
      'durian-dona',
      'Múi vàng, hương thơm dịu',
      165000,
      500,
      true,
    ],
    [
      'ca-phe-arabica',
      'Cà phê Arabica Cầu Đất',
      'Cà phê',
      'Cầu Đất, Lâm Đồng',
      'doi-ca-phe',
      'coffee-arabica',
      'Chua thanh, hậu ngọt',
      155000,
      250,
      false,
    ],
    [
      'chuoi-su',
      'Chuối sứ vườn nhà',
      'Chuối',
      'Cư M’gar, Đắk Lắk',
      'vuon-nha-lan',
      'banana-su',
      'Chín vàng, vị ngọt lành',
      28000,
      1000,
      true,
    ],
    [
      'rau-theo-mua',
      'Giỏ rau củ theo mùa',
      'Rau củ',
      'Đà Lạt, Lâm Đồng',
      'vuon-da-lat',
      'vegetables',
      'Đa dạng cho bữa cơm nhà',
      59000,
      1000,
      true,
    ],
    [
      'ca-chua',
      'Cà chua Đà Lạt',
      'Rau củ',
      'Đà Lạt, Lâm Đồng',
      'vuon-da-lat',
      'tomato',
      'Mọng nước, vị chua nhẹ',
      32000,
      500,
      true,
    ],
    [
      'tieu-den',
      'Tiêu đen nguyên hạt',
      'Hồ tiêu',
      'Cư Kuin, Đắk Lắk',
      'doi-ca-phe',
      'pepper',
      'Cay ấm, thơm nồng',
      65000,
      250,
      false,
    ],
    [
      'tieu-so',
      'Tiêu sọ chọn lọc',
      'Hồ tiêu',
      'Cư Kuin, Đắk Lắk',
      'doi-ca-phe',
      'pepper-white',
      'Sạch vỏ, vị cay sâu',
      85000,
      250,
      false,
    ],
  ];
export const products: Product[] = rows.map(
  ([id, name, category, origin, farmer, image, note, price, grams, perishable]) => ({
    id,
    name,
    category,
    origin,
    farmer,
    image: `/images/${image}.jpg`,
    note,
    perishable,
    description: `${name} được giới thiệu từ ${origin}. ${note}. Đóng gói theo khối lượng cố định, thuận tiện cho căn bếp mỗi ngày. Sản phẩm và thông tin nhà vườn là dữ liệu minh họa cho đồ án.`,
    variants: [
      {
        id: `${id}-small`,
        label: grams >= 1000 ? `${grams / 1000} kg` : `${grams} g`,
        grams,
        price,
        stock: 24,
      },
      {
        id: `${id}-large`,
        label: grams * 2 >= 1000 ? `${(grams * 2) / 1000} kg` : `${grams * 2} g`,
        grams: grams * 2,
        price: price * 2 - 5000,
        stock: 12,
      },
    ],
  }),
);
export const money = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
export const education: Record<
  string,
  { cultivation: string; harvest: string; processing: string; storage: string }
> = {
  Bơ: {
    cultivation: 'Cây bơ cần đất thoát nước tốt. Theo dõi độ ẩm và tỉa tán để vườn thông thoáng.',
    harvest: 'Chọn trái đủ độ già, cắt cuống bằng kéo và tránh làm trầy vỏ.',
    processing:
      'Phân loại, lau sạch nhẹ nhàng và đóng hộp chống dập. Không giới thiệu chứng nhận chưa được xác minh.',
    storage:
      'Để bơ cứng ở nơi thoáng. Khi chín, bảo quản lạnh và dùng sớm; bỏ quả có dấu hiệu hỏng.',
  },
  'Sầu riêng': {
    cultivation: 'Theo dõi nước tưới, thoát nước và sức khỏe cây theo từng giai đoạn phát triển.',
    harvest: 'Thu trái đủ độ già, tránh rơi va đập; thao tác với găng tay phù hợp.',
    processing: 'Tách múi trong khu vực vệ sinh, đóng hộp kín và duy trì chuỗi lạnh.',
    storage:
      'Múi tách sẵn cần được giữ lạnh. Dùng theo nhãn bảo quản và không để lâu ở nhiệt độ phòng.',
  },
  Chuối: {
    cultivation: 'Giữ đất đủ ẩm, thoát nước tốt; theo dõi sâu bệnh và vệ sinh vườn.',
    harvest: 'Thu buồng đủ độ già, đỡ buồng khi cắt để hạn chế tổn thương trái.',
    processing: 'Tách nải, phân loại và lót chống dập; ghi nhận ngày thu hái.',
    storage:
      'Để nơi thoáng, tránh nắng trực tiếp. Chuối chín dùng sớm; không bảo quản chung với thực phẩm có mùi mạnh.',
  },
  'Cà phê': {
    cultivation:
      'Chăm sóc đất, cây che bóng và nước tưới phù hợp điều kiện vườn; theo dõi nhật ký mùa vụ.',
    harvest: 'Ưu tiên quả chín, loại bỏ quả hư và tạp chất trước chế biến.',
    processing: 'Phơi hoặc chế biến ướt có kiểm soát, sau đó rang theo hồ sơ mẻ và đóng túi kín.',
    storage: 'Giữ túi kín ở nơi khô, mát, tránh ánh sáng. Chỉ xay lượng vừa đủ để giữ hương.',
  },
  'Rau củ': {
    cultivation:
      'Theo dõi nguồn nước tưới, đất trồng và nhật ký chăm sóc; không suy diễn chứng nhận hữu cơ.',
    harvest: 'Thu hái khi thời tiết mát, sử dụng dụng cụ sạch và tránh làm dập rau.',
    processing: 'Loại bỏ phần hỏng, phân loại và đóng gói phù hợp; rửa kỹ trước khi sử dụng.',
    storage: 'Bảo quản lạnh phù hợp từng loại rau, tách khỏi thịt sống và dùng sớm.',
  },
  'Hồ tiêu': {
    cultivation: 'Giữ vườn thông thoáng, quản lý thoát nước và theo dõi sức khỏe rễ.',
    harvest: 'Thu chùm khi đạt độ chín phù hợp, giữ nguyên liệu khỏi tiếp xúc nền bẩn.',
    processing: 'Tách hạt, làm sạch, phơi hoặc sấy có kiểm soát; tiêu sọ trải qua bước loại vỏ.',
    storage: 'Giữ hạt tiêu trong lọ kín, nơi khô mát. Xay trước khi dùng để giữ mùi thơm.',
  },
};
