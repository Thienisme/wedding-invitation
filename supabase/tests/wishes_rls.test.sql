-- Kiểm tra quyền truy cập bảng wishes.
-- Cách chạy: dán toàn bộ file vào Supabase Dashboard > SQL Editor rồi bấm Run.
-- Mọi thay đổi được ROLLBACK ở cuối, dữ liệu thật không bị ảnh hưởng.
-- Đạt: kết quả cuối là một dòng "TẤT CẢ ĐẠT". Không đạt: dừng ở lỗi "KHÔNG ĐẠT: ...".

begin;

-- Hàm tạm: chạy câu lệnh và yêu cầu nó phải thất bại đúng mã lỗi.
create function pg_temp.must_fail(label text, statement text, expected_state text)
returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when others then
    if sqlstate = expected_state then
      raise notice 'ok - %', label;
      return;
    end if;
    raise exception 'KHÔNG ĐẠT: % (mong đợi lỗi %, nhận %: %)', label, expected_state, sqlstate, sqlerrm;
  end;
  raise exception 'KHÔNG ĐẠT: % (câu lệnh lẽ ra phải bị chặn)', label;
end
$$;

create function pg_temp.must_be(label text, passed boolean)
returns void language plpgsql as $$
begin
  if passed is not true then raise exception 'KHÔNG ĐẠT: %', label; end if;
  raise notice 'ok - %', label;
end
$$;

-- Dữ liệu chuẩn bị, ghi bằng quyền quản trị
insert into public.wishes (id, name, message, is_approved) values
  ('00000000-0000-4000-8000-00000000000a', 'RLS test', 'đã duyệt', true),
  ('00000000-0000-4000-8000-00000000000b', 'RLS test', 'đang ẩn',  false);

-- ---------- Cấu trúc ----------
select pg_temp.must_be('RLS đang bật',
  (select relrowsecurity from pg_class where oid = 'public.wishes'::regclass));
select pg_temp.must_be('Khách chỉ được ghi name và message',
  (select array_agg(attname::text order by attname) = array['message', 'name']
     from pg_attribute
    where attrelid = 'public.wishes'::regclass and attnum > 0 and not attisdropped
      and has_column_privilege('anon', attrelid, attnum, 'INSERT')));
select pg_temp.must_be('Khách không có quyền UPDATE, DELETE, TRUNCATE',
  not has_any_column_privilege('anon', 'public.wishes', 'UPDATE')
  and not has_table_privilege('anon', 'public.wishes', 'DELETE')
  and not has_table_privilege('anon', 'public.wishes', 'TRUNCATE'));
select pg_temp.must_be('authenticated không có quyền nào',
  not has_any_column_privilege('authenticated', 'public.wishes', 'SELECT, INSERT, UPDATE')
  and not has_table_privilege('authenticated', 'public.wishes', 'DELETE'));

-- ---------- Từ đây chạy với quyền của khách ----------
set local role anon;

-- SELECT
select pg_temp.must_be('Khách đọc được lời chúc đã duyệt',
  exists (select id, name, message, created_at from public.wishes where id = '00000000-0000-4000-8000-00000000000a'));
select pg_temp.must_be('Khách không thấy lời chúc đang ẩn',
  not exists (select id from public.wishes where id = '00000000-0000-4000-8000-00000000000b'));
select pg_temp.must_fail('Khách không đọc được cột is_approved',
  'select is_approved from public.wishes', '42501');

-- INSERT hợp lệ
insert into public.wishes (name, message) values ('RLS test khách', 'Trăm năm hạnh phúc 💍');
select pg_temp.must_be('Khách gửi được lời chúc và thấy ngay',
  exists (select id from public.wishes where name = 'RLS test khách' and created_at = now()));
insert into public.wishes (name, message) values (repeat('ệ', 80), repeat('💐', 300));
select pg_temp.must_be('Nhận đủ 80 và 300 ký tự Unicode',
  exists (select id from public.wishes where name = repeat('ệ', 80)));

-- INSERT vào cột không được cấp quyền
select pg_temp.must_fail('Khách không tự đặt được id',
  $q$insert into public.wishes (id, name, message) values (gen_random_uuid(), 'a', 'b')$q$, '42501');
select pg_temp.must_fail('Khách không tự đặt được created_at',
  $q$insert into public.wishes (name, message, created_at) values ('a', 'b', '2099-01-01')$q$, '42501');
select pg_temp.must_fail('Khách không tự đặt được is_approved',
  $q$insert into public.wishes (name, message, is_approved) values ('a', 'b', true)$q$, '42501');

-- INSERT dữ liệu xấu
select pg_temp.must_fail('Chặn tên rỗng',
  $q$insert into public.wishes (name, message) values ('', 'b')$q$, '23514');
select pg_temp.must_fail('Chặn lời chúc chỉ có khoảng trắng',
  $q$insert into public.wishes (name, message) values ('a', E' \n\t ')$q$, '23514');
select pg_temp.must_fail('Chặn khoảng trắng Unicode',
  $q$insert into public.wishes (name, message) values (E'\u00A0\u200B\u3000', 'b')$q$, '23514');
select pg_temp.must_fail('Chặn giá trị NULL',
  $q$insert into public.wishes (name) values ('a')$q$, '42501'); -- RLS chạy trước NOT NULL
select pg_temp.must_fail('Chặn tên dài hơn 80 ký tự',
  $q$insert into public.wishes (name, message) values (repeat('a', 81), 'b')$q$, '22001');
select pg_temp.must_fail('Chặn lời chúc dài hơn 300 ký tự',
  $q$insert into public.wishes (name, message) values ('a', repeat('b', 301))$q$, '22001');

-- UPDATE, DELETE, TRUNCATE
select pg_temp.must_fail('Khách không sửa được lời chúc',
  $q$update public.wishes set message = 'x'$q$, '42501');
select pg_temp.must_fail('Khách không tự duyệt được lời chúc',
  $q$update public.wishes set is_approved = true$q$, '42501');
select pg_temp.must_fail('Khách không xóa được lời chúc',
  $q$delete from public.wishes where id = '00000000-0000-4000-8000-00000000000a'$q$, '42501');
select pg_temp.must_fail('Khách không TRUNCATE được bảng',
  $q$truncate public.wishes$q$, '42501');

-- ---------- Người dùng đăng nhập ----------
reset role;
set local role authenticated;
select pg_temp.must_fail('authenticated không đọc được', 'select id from public.wishes', '42501');
select pg_temp.must_fail('authenticated không ghi được',
  $q$insert into public.wishes (name, message) values ('a', 'b')$q$, '42501');

reset role;
select 'TẤT CẢ ĐẠT' as ket_qua;
rollback;
