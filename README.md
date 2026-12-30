# Thiệp cưới online

Website thiệp cưới một trang, viết bằng HTML, CSS và JavaScript thuần. Chạy trên GitHub Pages, lưu lời chúc vào Supabase, không cần backend và không cần build.

## Chạy thử

```bash
python3 -m http.server 5500
```

Mở <http://localhost:5500/>. Phải chạy qua HTTP server; mở trực tiếp file `index.html` sẽ không hoạt động.

Khi chưa cấu hình Supabase, phần lời chúc chạy ở **Demo Mode**: có lời chúc mẫu, gửi thử được, tải lại trang là mất.

## Đổi thông tin đám cưới

1. Sửa **`assets/js/config.js`**: tên, gia đình, ngày giờ, địa điểm, câu chuyện, sự kiện, album, mừng cưới. Đặt `features.<tên> = false` để ẩn một phần (gồm cả `attend` câu hỏi vui, `blast` nút bắn pháo, `sound` tiếng pháo).
2. Sửa các thẻ `<title>`, `description`, `og:*` ở đầu **`index.html`**. Zalo và Facebook chỉ đọc được ở đây.
3. Thay ảnh và nhạc theo bảng dưới.

| File | Kích thước gợi ý | Ghi chú |
| --- | --- | --- |
| `assets/images/faces/*` | 656 x 800, PNG nền trong | Đầu thật của nhân vật, xem mục bên dưới |
| `assets/images/street.webp` | 1536 x 1024 | Phố đêm, mép trên hòa vào màu `--night` |
| `assets/images/cast/*` | | Thân và đầu nhân vật; đổi tranh thì cập nhật tọa độ trong `cast.js` |
| `assets/images/gallery/*` | Cạnh dài 1200 đến 1600 | Khai báo đúng `width`, `height` trong `config.js` |
| `assets/images/og-cover.jpg` | 1200 x 630, JPG | Ảnh xem trước khi chia sẻ link, đang in tên minh họa |
| `assets/images/qr-placeholder.svg` | Vuông | Thay bằng QR thật, sửa `qrImage` trong `config.js` |
| `assets/audio/background.mp3` | Dưới 3 MB | Bạn cần có quyền sử dụng bản nhạc |

### Gắn mặt thật vào nhân vật

1. Chạy website trên máy rồi mở `http://localhost:5500/gan-mat.html`.
2. Chọn nhân vật, chọn ảnh nhìn thẳng, vẽ một vòng quanh đầu (gồm cả tóc). Ảnh chỉ xử lý trong trình duyệt.
3. Chỉnh cỡ đầu, bấm **Tải file PNG**, chép file vào `assets/images/faces/`.
4. Chép dòng cấu hình công cụ đưa ra vào mục `cast` trong `config.js`.

Mặt sẽ đổi ở mọi cảnh động. Riêng tranh trong album và `og-cover.jpg` là ảnh tĩnh, phải thay file.
Chỉ dùng ảnh của người đã đồng ý, vì website là công khai.

### Trò đùa

Sửa lời thoại, tin nhắn nhóm chat, chữ trên nút cấm bấm ở mục `jokes`; luật trò đập dép ở mục `game`. Tắt bằng `features.pranks`, `features.game`, `features.danger`.

Nén ảnh sang WebP, giữ mỗi ảnh dưới khoảng 250 KB:

```bash
cwebp -q 80 -resize 1200 0 anh-goc.jpg -o assets/images/gallery/01.webp
```

Không có `cwebp` thì dùng [squoosh.app](https://squoosh.app).

## Lời mời

Thiệp dùng lời mời chung cho mọi khách, sửa ở `texts.guests` trong `config.js`. Gửi cùng một link cho tất cả.

## Tài liệu

- [Triển khai Supabase và GitHub Pages](docs/DEPLOYMENT.md)
- [Database, duyệt lời chúc, chống spam](docs/DATABASE.md)
- [Kiến trúc mã nguồn](docs/ARCHITECTURE.md)
- [Kế hoạch và kết quả kiểm thử](docs/PROJECT_PLAN.md)

## Bản quyền tài nguyên

- Font Cormorant Garamond, Great Vibes, Be Vietnam Pro: SIL Open Font License, bản đầy đủ trong `assets/fonts`.
- Tranh nhân vật, phố đêm và album được tạo bằng AI (công cụ tạo ảnh của Codex) riêng cho dự án. Nhạc nền là bản remix điện tử tổng hợp từ Canon in D của Pachelbel (tác phẩm thuộc phạm vi công cộng).

Bản giao diện thanh lịch trước đây nằm trong `backup/thiep-ban-thanh-lich.zip` (không đưa lên GitHub).
