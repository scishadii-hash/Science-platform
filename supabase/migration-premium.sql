-- تحديث لقاعدة بيانات موجودة بالفعل: بيضيف الاشتراك.
-- لو لسه مشغلتش schema.sql أصلاً، مش محتاج الملف ده (schema.sql فيه كل ده).
-- الصق الملف في Supabase > SQL Editor واضغط Run. تشغيله أكتر من مرة مفيهوش مشكلة.

alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists premium_until timestamptz;

-- ملي الإيميلات للحسابات اللي اتسجلت قبل كده
update public.profiles p
set email = lower(u.email)
from auth.users u
where u.id = p.id and p.email is null;

-- الحسابات الجديدة تتسجل بإيميلها
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- مهم: الطالب ميقدرش يفعّل الاشتراك لنفسه. بس الأدمن.
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and premium_until is not distinct from (select p.premium_until from public.profiles p where p.id = auth.uid())
  );
