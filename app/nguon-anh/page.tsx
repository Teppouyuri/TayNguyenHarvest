import assets from '@/docs/ASSETS.json';
export default function Credits() {
  return (
    <div className="page prose">
      <div className="page-header">
        <h1>Nguồn ảnh & ghi nhận</h1>
        <p>
          Hình ảnh stock chỉ để minh họa, không đại diện nhà vườn, giống cây hoặc mùa vụ thực tế.
          Nhân vật nhà vườn là hư cấu.
        </p>
      </div>
      {assets.map((a) => (
        <article key={a.file} className="panel order-card">
          <h2>{a.file.split('/').at(-1)}</h2>
          <p>Ảnh: {a.creator}</p>
          <a className="text-link" href={a.source}>
            Trang ảnh gốc
          </a>
          <p>
            <a className="text-link" href={a.licenseUrl}>
              Giấy phép {a.license}
            </a>
          </p>
          <p className="help">Ảnh được thay đổi kích thước và cắt khung khi hiển thị.</p>
        </article>
      ))}
      <p>
        Logo, giao diện và chuyển động được tạo riêng cho đồ án. Không sử dụng thương hiệu hay tài
        sản từ các trang tham khảo.
      </p>
    </div>
  );
}
