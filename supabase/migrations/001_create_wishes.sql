-- Sổ lưu bút: bảng wishes, ràng buộc dữ liệu, quyền tối thiểu, RLS và Realtime.
-- Chạy một lần trong Supabase Dashboard > SQL Editor, hoặc bằng Supabase CLI.

create table public.wishes (
  id          uuid         primary key default gen_random_uuid(),
  name        varchar(80)  not null,
  message     varchar(300) not null,
  created_at  timestamptz  not null default now(),
  is_approved boolean      not null default true,

  -- Phải có ít nhất một ký tự nhìn thấy được. Loại cả khoảng trắng Unicode và ký tự rộng bằng 0.
  constraint wishes_name_not_blank
    check (name ~ '[^[:space:]\u00A0\u2000-\u200D\u202F\u205F\u2060\u3000\uFEFF]'),
  constraint wishes_message_not_blank
    check (message ~ '[^[:space:]\u00A0\u2000-\u200D\u202F\u205F\u2060\u3000\uFEFF]')
);

comment on table public.wishes is 'Lời chúc của khách mời. Khách chỉ đọc dòng đã duyệt và chỉ ghi được name, message.';
comment on column public.wishes.is_approved is 'FALSE để ẩn lời chúc khỏi website mà không xóa.';

-- Phục vụ đúng một truy vấn: lời chúc đã duyệt, mới nhất trước.
create index wishes_approved_newest_idx
  on public.wishes (created_at desc, id desc)
  where is_approved;

-- ---------- Quyền ----------
-- Supabase có thể cấp sẵn toàn quyền cho anon và authenticated: thu hồi hết rồi cấp lại tối thiểu.
revoke all on table public.wishes from public, anon, authenticated;

grant usage on schema public to anon;
grant select (id, name, message, created_at) on table public.wishes to anon;
grant insert (name, message) on table public.wishes to anon;
-- Không cấp UPDATE, DELETE. Không cấp gì cho authenticated vì website không có đăng nhập.

-- ---------- Row Level Security ----------
alter table public.wishes enable row level security;

create policy "Khach doc loi chuc da duyet"
  on public.wishes for select
  to anon
  using (is_approved);

-- Quyền theo cột ở trên đã chặn khách tự đặt id, created_at, is_approved.
-- Không kiểm tra is_approved ở đây, để có thể đổi giá trị mặc định sang FALSE (duyệt trước) khi cần.
create policy "Khach gui loi chuc"
  on public.wishes for insert
  to anon
  with check (char_length(name) <= 80 and char_length(message) <= 300);

-- ---------- Realtime ----------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'wishes'
     )
  then
    alter publication supabase_realtime add table public.wishes;
  end if;
end
$$;
