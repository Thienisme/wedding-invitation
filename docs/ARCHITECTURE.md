# Kiến trúc

## Tổng quan

```text
Trình duyệt ──(HTML/CSS/JS tĩnh)── GitHub Pages
     │
     ├── HTTPS  ── Supabase Data API ─┐
     └── WSS    ── Supabase Realtime ─┴── PostgreSQL: public.wishes (RLS)
```

Không có backend riêng, không có bước build. JavaScript là ES module gốc, vì vậy cần mở qua HTTP server (mở trực tiếp file bằng `file://` sẽ không chạy).

## Module JavaScript

| File | Trách nhiệm |
| --- | --- |
| `config.js` | **Nơi duy nhất** chứa dữ liệu đám cưới, feature flags và cấu hình Supabase |
| `main.js` | Điểm khởi động: gọi các module theo thứ tự, cô lập lỗi từng phần |
| `fallback.js` | Script thường: ghi nhớ lần bấm khi module chưa tải xong, tự tải lại khi module lỗi |
| `content.js` | Đổ dữ liệu từ `config.js` vào HTML |
| `utils.js` | Tạo DOM an toàn, định dạng ngày giờ Việt Nam |
| `invitation.js` | Màn mở đầu: châm ngòi, bắn pháo, vào trang chính |
| `cast.js` | Xếp lớp ảnh thân và ảnh đầu trong SVG, thay đầu bằng ảnh thật từ `config.cast` |
| `fireworks.js` | Pháo hoa trên canvas và tiếng pháo (Web Audio) |
| `pranks.js` | Chọc nhân vật, chữ nảy và đồ bay khi nhấp, tiêu đề rụng chữ, nút cấm bấm, tin nhắn nhóm chat |
| `game.js` | Trò đập dép 15 giây |
| `sfx.js` | Tiếng động tổng hợp bằng Web Audio |
| `live.js` | Lời chúc trôi kiểu livestream, thả tim, khung viết nhanh; nghe sự kiện `wishes:change` từ `wishes.js` |
| `face-tool.js` | Công cụ khoanh đầu cho `gan-mat.html`, website chính không nạp |
| `fun.js` | Gắn cảnh vào trang, bắn pháo ở trang bìa, nút bắn pháo, câu hỏi vui |
| `countdown.js` | Đếm ngược và lịch tháng |
| `gallery.js` | Album và lightbox |
| `music.js` | Nhạc nền |
| `supabase.js` | Xác định chế độ, nạp thư viện và khởi tạo client |
| `wishes.js` | Form, danh sách, đồng bộ lời chúc (`fetchWishes`, `submitWish`, `renderWishes`, `subscribeToWishes`, `unsubscribeFromWishes`, `initializeWishAnimation`) |
| `wishes-live.js` | Kho lời chúc trên Supabase, chỉ dùng ở Live Mode |
| `wishes-demo.js` | Kho lời chúc trong bộ nhớ, chỉ dùng ở Demo Mode |
| `marquee.js` | Bộ cuộn dọc vô hạn, không biết gì về lời chúc |

So với cấu trúc đề bài có thêm mười ba file JavaScript (`pranks`, `game`, `sfx`, `face-tool`, `cast`, `fireworks`, `fun`, `fallback`, `content`, `utils`, `wishes-live`, `wishes-demo`, `marquee`) và `fonts.css` để mỗi file chỉ giữ một trách nhiệm và để dữ liệu demo không lẫn vào luồng dữ liệu thật.

`index.html` chỉ giữ khung và nhãn cố định. Phần tử có thuộc tính `data-text="couple.bride.name"` được điền từ `config.js`. **Ngoại lệ duy nhất** là các thẻ `<title>`, `description`, `og:*`: Zalo và Facebook không chạy JavaScript nên các thẻ này bắt buộc phải ghi sẵn trong HTML.

## Chế độ của phần lời chúc

| Chế độ | Khi nào | Hành vi |
| --- | --- | --- |
| `demo` | Cả `url` và `publishableKey` đều trống | Lưu trong bộ nhớ, hiện thông báo Demo Mode, không tải thư viện Supabase |
| `live` | Cả hai hợp lệ | Đọc, ghi, Realtime với Database thật; không bao giờ có lời chúc mẫu |
| `invalid` | Chỉ điền một giá trị, sai định dạng, hoặc lỡ dán Secret Key | Khóa form, hiện lỗi; chi tiết nằm trong Console |

Cấu hình sai **không** tự rơi về Demo Mode, vì khách sẽ tưởng lời chúc đã được lưu.

## Luồng đồng bộ lời chúc

`state` là một `Map` theo `id`, nên cùng một lời chúc đến từ nhiều nguồn vẫn chỉ có một bản.

1. Tải 50 lời chúc mới nhất, rồi đăng ký Realtime.
2. `INSERT`, `UPDATE` ghi vào `Map`; `DELETE` xóa theo `id`.
3. Sau khi gửi thành công thì tải lại danh sách. Client không đoán `id` hay thời gian.
4. Đồng bộ định kỳ: 60 giây khi Realtime hoạt động, 15 giây khi Realtime mất kết nối, dừng khi tab bị ẩn.
5. Khi có mạng lại, khi quay lại tab, và khi kênh Realtime kết nối lại: tải lại danh sách.

**Vì sao vẫn cần bước 4 dù đã có Realtime?** Khi quản trị viên đặt `is_approved = FALSE`, dòng đó không còn thỏa RLS nên Supabase có thể không gửi sự kiện cho khách. Đồng bộ định kỳ bảo đảm lời chúc bị ẩn sẽ biến mất trong khoảng 60 giây.

## Cuộn lời chúc

- **Đang chạy:** danh sách được nhân đôi, bản sao có `aria-hidden`. Vị trí tăng dần theo thời gian thực và lấy dư theo chiều cao một bản, nên điểm nối không nhìn thấy được. Chỉ dùng `transform`.
- **Tạm dừng** hoặc `prefers-reduced-motion`: bỏ bản sao, chuyển sang vùng cuộn thường, giữ nguyên vị trí đang đọc.
- Di chuột, chạm hoặc focus thì tạm giữ. Ra khỏi màn hình thì vòng lặp dừng hẳn.
- Khi có lời chúc mới, vị trí được neo theo card đang đọc nên không bị nhảy.
- Danh sách ngắn hơn khung nhìn thì hiển thị tĩnh.

## Thư viện bên thứ ba

| Thư viện | Phiên bản | Mục đích | Cách nạp |
| --- | --- | --- | --- |
| `@supabase/supabase-js` | 2.120.1 (cố định) | Data API và Realtime | jsDelivr, có SRI, chỉ nạp ở Live Mode sau khi khách mở thiệp |

Font được lưu trong `assets/fonts` (giấy phép OFL đi kèm), không gọi Google Fonts.

## Bảo mật phía trình duyệt

- Mọi dữ liệu từ khách và URL đều qua `textContent`. Mã nguồn không dùng `innerHTML`.
- Content Security Policy trong `index.html` chỉ cho phép script từ chính website và jsDelivr, kết nối tới `*.supabase.co`.
- Quyền thực sự nằm ở Database, xem [DATABASE.md](DATABASE.md).
