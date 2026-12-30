# Hướng dẫn triển khai

Có thể làm phần B trước để đưa giao diện lên ở Demo Mode, rồi quay lại phần A.

## A. Supabase

1. **Tạo project.** Đăng nhập [supabase.com/dashboard](https://supabase.com/dashboard), bấm **New project**. Chọn region Singapore để gần Việt Nam.
2. **Chạy migration.** Mở **SQL Editor**, dán toàn bộ `supabase/migrations/001_create_wishes.sql`, bấm **Run**. File này đã gồm bảng, quyền, RLS và Realtime. Chỉ chạy một lần.
3. **Kiểm tra quyền.** Chạy `supabase/tests/wishes_rls.test.sql` trong SQL Editor. Phải thấy `TẤT CẢ ĐẠT`.
4. **Kiểm tra Realtime.** Mở **Database > Publications > supabase_realtime** và chắc chắn bảng `wishes` đang bật. Nếu chưa:
   ```sql
   alter publication supabase_realtime add table public.wishes;
   ```
5. **Lấy thông tin kết nối.** Bấm **Connect** ở đầu trang project để xem Project URL và Publishable Key. Key cũng có trong **Settings > API Keys**.
6. **Điền vào `assets/js/config.js`:**
   ```js
   supabase: {
     url: 'https://<project-ref>.supabase.co',
     publishableKey: 'sb_publishable_...',
   },
   ```

Publishable Key được phép công khai. **Không bao giờ** dán Secret Key (`sb_secret_...`) hoặc `service_role`. Nếu lỡ đưa lên GitHub, hãy thu hồi key ngay; xóa commit là không đủ.

Project miễn phí có thể bị Supabase tạm dừng khi lâu không hoạt động. Hãy mở Dashboard kiểm tra vài ngày trước lễ cưới.

## B. GitHub Pages

1. Tạo repository trống trên GitHub, ví dụ `wedding-invitation`. Với tài khoản miễn phí, repository cần ở chế độ public.
2. Trong thư mục dự án:
   ```bash
   git init
   git add .
   git commit -m "Thiệp cưới online"
   git branch -M main
   git remote add origin https://github.com/USERNAME/wedding-invitation.git
   git push -u origin main
   ```
3. Vào **Settings > Pages**, phần **Build and deployment** chọn **Deploy from a branch**, nhánh `main`, thư mục `/ (root)`, bấm **Save**.
4. Đợi vài phút rồi mở `https://USERNAME.github.io/wedding-invitation/`.

Repository public nghĩa là tên, địa chỉ nhà, ảnh và số tài khoản trong `config.js` đều công khai.

## C. Ảnh xem trước trên Zalo, Facebook, Messenger

Sau khi có địa chỉ thật, sửa trong `<head>` của `index.html`:

```html
<meta property="og:url" content="https://USERNAME.github.io/wedding-invitation/">
<meta property="og:image" content="https://USERNAME.github.io/wedding-invitation/assets/images/og-cover.jpg">
```

Đồng thời sửa `<title>`, `description`, `og:title`, `og:description`, `og:image:alt`, và thay `assets/images/og-cover.jpg` (1200 x 630, JPG) vì ảnh hiện tại in sẵn tên minh họa.

Facebook và Zalo lưu bản xem trước cũ. Sau khi sửa, dán link vào [Sharing Debugger](https://developers.facebook.com/tools/debug/) và bấm **Scrape Again**. Với Zalo, dùng công cụ Debug Sharing trên trang Zalo for Developers.

## D. Kiểm tra sau khi deploy

- [ ] Trang mở được, Console không có lỗi, không còn dòng Demo Mode.
- [ ] Gửi một lời chúc, dòng mới xuất hiện trong Table Editor.
- [ ] Mở trên hai thiết bị: gửi ở máy này, máy kia tự cập nhật.
- [ ] Đặt `is_approved = FALSE`, lời chúc biến mất trong khoảng 60 giây.
- [ ] Bật, tắt nhạc trên iPhone và Android thật.
- [ ] Mở link từ trong ứng dụng Zalo và Messenger.
- [ ] Các nút Chỉ đường tới đúng địa điểm.
- [ ] Quét thử từng mã QR mừng cưới bằng ứng dụng ngân hàng.
- [ ] Xóa lời chúc thử nghiệm.

## E. Tên miền riêng (tùy chọn)

1. Trong **Settings > Pages > Custom domain**, nhập tên miền.
2. Tại nhà cung cấp tên miền, tạo bản ghi:
   - tên miền con, ví dụ `cuoi.example.com`: `CNAME` trỏ tới `USERNAME.github.io`;
   - tên miền gốc: các bản ghi `A` theo [tài liệu GitHub Pages](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site).
3. Khi DNS đã nhận, bật **Enforce HTTPS**.
4. Cập nhật lại `og:url` và `og:image`.

Nếu dùng tên miền riêng cho Supabase, thêm tên miền đó vào `connect-src` (cả `https://` và `wss://`) của thẻ Content-Security-Policy trong `index.html`.

## Xử lý sự cố

| Hiện tượng | Nguyên nhân thường gặp |
| --- | --- |
| Bấm Mở thiệp không phản ứng | `config.js` sai cú pháp (thiếu dấu phẩy, dấu nháy). Xem dòng lỗi trong Console |
| "Phần lời chúc tạm thời chưa hoạt động" | Sai URL hoặc key. Lý do cụ thể ở Console |
| "Chưa tải được lời chúc" | Chưa chạy migration, project bị tạm dừng, hoặc mất mạng |
| Gửi được nhưng máy khác chậm cập nhật | Chưa bật Realtime cho `wishes`; website đang dùng chế độ đồng bộ dự phòng |
| Sửa rồi nhưng web vẫn như cũ | GitHub Pages và trình duyệt lưu đệm; đợi khoảng 10 phút hoặc tải lại không dùng cache |
