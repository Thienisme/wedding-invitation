# Database và sổ lưu bút

Toàn bộ dữ liệu nằm trong một bảng `public.wishes`, tạo bởi `supabase/migrations/001_create_wishes.sql`.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Tự sinh |
| `name` | `varchar(80)` | Không được trống |
| `message` | `varchar(300)` | Không được trống |
| `created_at` | `timestamptz` | Tự sinh |
| `is_approved` | `boolean` | Mặc định `TRUE`; `FALSE` là ẩn |

## Quyền của khách (role `anon`)

| Thao tác | Quyền | Được chặn bởi |
| --- | --- | --- |
| SELECT | Chỉ dòng đã duyệt, bốn cột đầu | RLS và quyền theo cột |
| INSERT | Chỉ `name`, `message` | Quyền theo cột |
| UPDATE, DELETE, TRUNCATE | Không | Không cấp quyền |

Role `authenticated` không có quyền gì vì website không có đăng nhập.

## Kiểm tra quyền

Dán toàn bộ `supabase/tests/wishes_rls.test.sql` vào **SQL Editor** và bấm **Run**. Kết quả đúng là một dòng `TẤT CẢ ĐẠT`. Mọi thay đổi được rollback nên có thể chạy trên Database thật.

## Dữ liệu mẫu

`supabase/seed.sql` chỉ dành cho Database kiểm thử. Script tự dừng nếu bảng đã có dữ liệu. Xóa dữ liệu mẫu trước khi gửi thiệp:

```sql
delete from public.wishes where name like 'Khách mẫu %';
```

## Quản lý lời chúc

Vào Supabase Dashboard > **Table Editor** > bảng `wishes`.

| Việc cần làm | Cách làm | Khi nào khách thấy thay đổi |
| --- | --- | --- |
| Ẩn | Đổi `is_approved` thành `FALSE` | Tối đa khoảng 60 giây |
| Hiện lại | Đổi `is_approved` thành `TRUE` | Ngay, qua Realtime |
| Xóa hẳn | Chọn dòng > **Delete** (không khôi phục được) | Ngay, qua Realtime |

Nên ẩn thay vì xóa. Ẩn chậm hơn vì Supabase kiểm tra RLS trước khi gửi sự kiện: dòng vừa bị ẩn không còn đọc được nên có thể không có sự kiện nào tới khách, và website phải chờ lần đồng bộ định kỳ.

**Duyệt trước khi hiển thị:** chạy lệnh dưới đây. Khách gửi xong sẽ thấy thông báo lời chúc đang chờ duyệt.

```sql
alter table public.wishes alter column is_approved set default false;
```

**Khóa sổ lưu bút sau đám cưới:**

```sql
revoke insert (name, message) on public.wishes from anon;
```

## Chống spam: điều cần biết trước khi công khai

RLS trả lời câu hỏi "được làm gì", không trả lời "được làm bao nhiêu lần". Publishable Key nằm công khai trong mã nguồn, nên ai cũng có thể viết script gọi thẳng API để gửi hàng nghìn lời chúc hợp lệ. Thời gian chờ 15 giây trên giao diện chỉ ngăn bấm nhầm và **không phải** biện pháp bảo mật.

Gửi thiệp riêng cho người quen thì cấu hình hiện tại thường là đủ, nhất là khi bật duyệt trước. Nếu đăng link công khai, hãy chuyển việc ghi dữ liệu sang Edge Function:

1. Tạo widget Cloudflare Turnstile cho tên miền của website, lấy Site Key (công khai) và Secret Key (bí mật).
2. Tạo Edge Function `submit-wish`:
   - chỉ nhận `POST` từ đúng tên miền website;
   - gửi token Turnstile tới `https://challenges.cloudflare.com/turnstile/v0/siteverify` để xác minh;
   - giới hạn số lần gửi theo IP phía server, ví dụ 3 lần mỗi 10 phút, lưu bộ đếm trong bảng riêng mà khách không có quyền đọc (nên băm IP);
   - kiểm tra lại độ dài và nội dung, rồi ghi bằng Secret Key đặt trong **Edge Function Secrets**, không bao giờ đặt trong repository.
3. Trong `assets/js/wishes-live.js`, đổi hàm `add()` sang gọi `client.functions.invoke('submit-wish', ...)`; thêm widget vào form và thêm `https://challenges.cloudflare.com` vào `script-src`, `frame-src` của CSP trong `index.html`.
4. **Bắt buộc:** thu hồi quyền ghi trực tiếp. Bỏ bước này thì bot vẫn gọi thẳng API và bỏ qua toàn bộ CAPTCHA.

```sql
revoke insert (name, message) on public.wishes from anon;
drop policy "Khach gui loi chuc" on public.wishes;
```

Sau bước 4, các mục test "Khách gửi được lời chúc" sẽ báo không đạt. Đó là kết quả đúng.

## Nâng cấp supabase-js

Phiên bản và mã SRI nằm ở đầu `assets/js/supabase.js`. Đổi phiên bản thì phải tính lại mã:

```bash
curl -s https://cdn.jsdelivr.net/npm/@supabase/supabase-js@PHIEN_BAN/dist/umd/supabase.js \
  | openssl dgst -sha384 -binary | openssl base64 -A
```
