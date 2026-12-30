# Kế hoạch dự án

Website thiệp cưới online một trang, chạy tĩnh trên GitHub Pages, lưu lời chúc vào Supabase.

## Phạm vi

- 11 section: phong bì mở thiệp, hero, lời mời, cô dâu chú rể, chuyện tình yêu, đếm ngược, sự kiện, album, lời chúc (dạng livestream, không chiếm section riêng), mừng cưới, lời cảm ơn; kèm nút nhạc nền.
- Lời mời chung cho mọi khách (đã bỏ cá nhân hóa bằng `?guest=`).
- Lời chúc trôi trên màn hình kiểu livestream, form viết mở trong khung: hai trường, Realtime, Demo Mode và Live Mode tách riêng.

**Không làm trong phiên bản này:** đăng nhập, xác nhận tham dự, thanh toán, quản lý nhiều đám cưới, trang quản trị.

## Định hướng thiết kế

Lấy cảm hứng từ thiệp in giấy mỹ thuật, không phải landing page:

| Ý tưởng | Áp dụng |
| --- | --- |
| Phong bì có sáp niêm phong, nắp mở 3D (mẫu Bordeaux, The Knot trên Framer) | Phong bì xanh rêu, dấu sáp vàng khắc chữ lồng, thiệp trượt lên rồi mở ra trang |
| Chữ serif lớn trên nền be, ít trang trí (Greenvelope) | Cormorant Garamond cho tiêu đề; Great Vibes chỉ dùng cho tên cô dâu chú rể |
| Thiệp cưới Việt truyền thống | Hai cột nhà trai, nhà gái; cụm "Thứ, ngày, tháng" có vạch dọc; ngày âm lịch |
| Thiệp giấy mỹ thuật cao cấp | Nền giấy có vân, thẻ viền kim hai lớp, cụm hoa ở góc, ảnh chân dung trong khung vòm |
| Thiệp mời di động Hàn Quốc | Lịch tháng đánh dấu ngày cưới bằng hình trái tim; thông tin mừng cưới thu gọn, khách tự mở |

## Lộ trình

| Phase | Nội dung | Trạng thái |
| --- | --- | --- |
| 1 | Phân tích, `PROJECT_PLAN.md`, `ARCHITECTURE.md` | Hoàn thành |
| 2 | Cấu trúc thư mục, HTML, CSS, tài nguyên minh họa | Hoàn thành |
| 3 | Mở thiệp, đếm ngược, nhạc, album, tên khách | Hoàn thành |
| 4 | Sổ lưu bút, migration, RLS, Realtime | Hoàn thành |
| 5 | Kiểm thử, hiệu năng, bảo mật | Hoàn thành ở môi trường local; phần cần dịch vụ thật nằm ở mục Chưa kiểm thử |
| 6 | README, tài liệu triển khai | Hoàn thành |

## File theo từng phase

| Phase | File |
| --- | --- |
| 1 | `docs/PROJECT_PLAN.md`, `docs/ARCHITECTURE.md` |
| 2 | `index.html`, `favicon.ico`, `.gitignore`, `.nojekyll`, `assets/css/*`, `assets/fonts/*`, `assets/images/*`, `assets/audio/*`, `assets/js/config.js` |
| 3 | `main.js`, `content.js`, `utils.js`, `invitation.js`, `countdown.js`, `gallery.js`, `music.js` |
| 4 | `supabase.js`, `wishes.js`, `wishes-live.js`, `wishes-demo.js`, `marquee.js`, `supabase/**` |
| 5 | Chỉnh `style.css`, `responsive.css`, `variables.css`, `index.html`, test RLS |
| 6 | `README.md`, `docs/DATABASE.md`, `docs/DEPLOYMENT.md` |

## Kết quả kiểm thử (29.12.2026)

Chạy bằng Playwright trên Google Chrome (macOS). Script kiểm thử không nằm trong repository.

**Đã chạy và đạt**

- Giao diện ở 320, 375, 390, 768, 1024, 1440px và điện thoại xoay ngang: không tràn ngang, không ảnh lỗi, không lỗi Console.
- Mở thiệp bằng chuột và bàn phím; nhạc chỉ tải sau khi mở; bật, tắt; thiếu file nhạc.
- Đếm ngược đúng giờ Việt Nam khi máy ở ba múi giờ khác nhau; hết giờ; không có số âm.
- Album: phóng to, chuyển ảnh, quay vòng, phím mũi tên, Escape.
- Form: dữ liệu rỗng, quá dài, bấm gửi nhiều lần, XSS qua form và qua URL.
- Cuộn vô hạn: điểm nối khớp, tạm dừng, di chuột, giảm chuyển động, không nhảy khi có lời chúc mới.
- Cấu hình Supabase sai hoặc dán nhầm Secret Key: form bị khóa.
- Quyền Database: 24 kiểm tra trong `wishes_rls.test.sql` đạt trên PostgreSQL nhúng (PGlite). Test báo lỗi đúng khi cố tình tắt RLS hoặc cấp thừa quyền.
- Live Mode: thư viện supabase-js thật nối vào **máy chủ giả lập** Data API và Realtime, dữ liệu trên PGlite với đúng migration. Đã thử hai trình duyệt cùng lúc, lỗi 500, mất mạng, Realtime đứt rồi nối lại, sự kiện trùng, sửa, ẩn, xóa, 50 dòng, chặn CDN.
- Chạy trong thư mục con như GitHub Pages project site.

**Chưa kiểm thử**

- Project Supabase thật (chưa có thông tin kết nối).
- GitHub Pages thật và ảnh xem trước trên Zalo, Facebook, Messenger.
- Safari, Firefox và điện thoại thật. Cần thử nhạc và hiệu ứng phong bì trên iPhone.

## Lần chỉnh giao diện sau góp ý

- Bộ minh họa mới (cặp đôi, hoa cưới) thay cho bình hoa; thêm `floral.webp`, `paper.webp`.
- Lời mời, sự kiện, lịch, form và phần mừng cưới thành thẻ giấy viền kim; bố cục căn giữa; nút bấm rộng trên điện thoại.
- Cánh hoa rơi ở trang bìa, tắt bằng `features.petals`. Giữ 60 khung hình/giây khi giả lập CPU chậm 4 lần.
- Mạng yếu: bấm mở thiệp khi trang chưa tải xong vẫn được ghi nhận; module tải lỗi thì tự tải lại.
- Sửa lỗi: trang phía sau phong bì vẫn cuộn được; bộ cuộn lời chúc đọc nhầm trạng thái hiển thị cũ.

## Phong cách "Boy phố lấy vợ"

Chủ dự án muốn táo bạo, hài hước hơn, nên phần nhìn được làm lại hoàn toàn. Bảng màu và font tiêu đề ban đầu không còn áp dụng, trừ thiệp mời vẫn giữ kiểu chữ trang trọng.

- Màn mở đầu là phố đêm: khách châm ngòi, chú rể và hai người bạn bắn pháo hoa.
- Nhân vật chibi đầu to thân bé (tạo ảnh bằng Codex), tách thân và đầu, có thể gắn ảnh mặt thật qua `config.cast`.
- Thẻ nhân vật có chỉ số vui, chuyện tình thành truyện tranh, xe rước dâu, nút "Bận mất rồi" biết né, nút bắn pháo.
- Đầu nhân vật là ảnh thật cắt nguyên cái; khoanh ảnh bằng `gan-mat.html`.
- Trò phá: chọc nhân vật, đồ vật bay khi nhấp, tiêu đề rụng chữ, nút cấm bấm, trò đập dép, tin nhắn nhóm chat.
- Nhạc nền đổi thành bản remix điện tử của Canon in D.
- Các mục "thiệp giấy, cánh hoa rơi" ở trên thuộc bản cũ, lưu trong `backup/`.

## Cần chủ dự án cung cấp

- Tên, gia đình, ngày giờ, địa chỉ, ngày âm lịch, câu chuyện, ảnh thật.
- Ảnh `og-cover.jpg` mới và nhạc có quyền sử dụng, nếu muốn thay.
- Thông tin và mã QR mừng cưới, hoặc tắt `features.gift`.
- Supabase Project URL và Publishable Key; địa chỉ website sau khi deploy để điền `og:url`, `og:image`.
