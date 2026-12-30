-- DỮ LIỆU MINH HỌA, chỉ dành cho Database kiểm thử.
-- KHÔNG chạy trên Database của đám cưới thật. File này không được chạy tự động khi deploy.
-- Để an toàn, script dừng lại nếu bảng đã có dữ liệu.

do $$
begin
  if exists (select 1 from public.wishes) then
    raise exception 'Bảng wishes đã có dữ liệu, không nạp dữ liệu mẫu.';
  end if;

  insert into public.wishes (name, message, created_at, is_approved) values
    ('Khách mẫu 1', 'Chúc hai bạn trăm năm hạnh phúc!',                                 now() - interval '5 minutes', true),
    ('Khách mẫu 2', 'Chúc cô dâu chú rể một đời bình an, một nhà ấm áp.',               now() - interval '2 hours',   true),
    ('Khách mẫu 3', E'Mãi yêu nhau như ngày hôm nay nhé!\nHẹn gặp ở tiệc cưới.',        now() - interval '5 hours',   true),
    ('Khách mẫu 4', 'Mong tổ ấm nhỏ của hai bạn luôn đầy tiếng cười.',                  now() - interval '1 day',     true),
    ('Khách mẫu 5', 'Kiểm tra XSS: <img src=x onerror=alert(1)> phải hiện thành chữ.',  now() - interval '2 days',    true),
    ('Khách mẫu 6', 'Lời chúc này đang bị ẩn, khách không được nhìn thấy.',              now() - interval '3 days',    false);
end
$$;
