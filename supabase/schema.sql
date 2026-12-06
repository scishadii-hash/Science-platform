-- منصة كلية العلوم: قاعدة البيانات
-- الصق الملف ده كله في Supabase > SQL Editor واضغط Run مرة واحدة.

-- ============ الجداول ============

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  level int check (level between 1 and 4) default 1,
  division text,
  role text not null default 'student' check (role in ('student','moderator','admin')),
  email text,
  premium_until timestamptz,  -- الاشتراك شغال لحد التاريخ ده (فاضي = مجاني)
  created_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text,
  code text,
  level int not null check (level between 1 and 4),
  division text,            -- null = مادة لكل الشعب
  description text,
  difficulty int not null default 3 check (difficulty between 1 and 5),
  created_at timestamptz not null default now()
);

create table if not exists public.lectures (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null,
  position int not null default 1,
  content text,             -- شرح المحاضرة (نص)
  kind text not null default 'theory' check (kind in ('theory','practical')),
  created_at timestamptz not null default now()
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  lecture_id uuid references public.lectures(id) on delete set null,
  title text not null,
  type text not null default 'link' check (type in ('pdf','video','link','exam')),
  url text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lecture_id uuid not null references public.lectures(id) on delete cascade,
  primary key (user_id, lecture_id)
);

create table if not exists public.progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lecture_id uuid not null references public.lectures(id) on delete cascade,
  done_at timestamptz not null default now(),
  primary key (user_id, lecture_id)
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  subject_id uuid references public.subjects(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  primary key (user_id, day)
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_name text not null,
  exam_date date not null,
  difficulty int not null default 3 check (difficulty between 1 and 5),
  lectures_count int not null default 10 check (lectures_count > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  minutes int not null check (minutes > 0),
  subject_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.research_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  topic text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

create index if not exists lectures_subject_idx on public.lectures(subject_id, position);
create index if not exists resources_subject_idx on public.resources(subject_id);
create index if not exists chat_user_idx on public.chat_messages(user_id, created_at desc);
create index if not exists exams_user_idx on public.exams(user_id, exam_date);

-- ============ دوال مساعدة ============

create or replace function public.is_staff()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('moderator','admin')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ينشئ بروفايل تلقائي لما يتسجل مستخدم جديد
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- عداد الاستخدام اليومي للمساعد الذكي (بيرجع العدد بعد الزيادة)
create or replace function public.bump_ai_usage()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  c int;
begin
  insert into public.ai_usage (user_id, day, count)
  values (auth.uid(), current_date, 1)
  on conflict (user_id, day) do update set count = public.ai_usage.count + 1
  returning count into c;
  return c;
end;
$$;

-- ============ الأمان (Row Level Security) ============

alter table public.profiles       enable row level security;
alter table public.subjects       enable row level security;
alter table public.lectures       enable row level security;
alter table public.resources      enable row level security;
alter table public.favorites      enable row level security;
alter table public.progress       enable row level security;
alter table public.chat_messages  enable row level security;
alter table public.ai_usage       enable row level security;
alter table public.exams          enable row level security;
alter table public.study_sessions enable row level security;
alter table public.research_notes enable row level security;

-- profiles: كل واحد يشوف ويعدل بروفايله بس، والمشرف يشوف الكل. ممنوع الطالب يغير دوره.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select using (id = auth.uid() or public.is_staff());

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and premium_until is not distinct from (select p.premium_until from public.profiles p where p.id = auth.uid())
  );

drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles
  for update using (public.is_admin()) with check (public.is_admin());

-- المحتوى الأكاديمي: أي مستخدم مسجل يقرأ، المشرفين بس يكتبوا
drop policy if exists subjects_read on public.subjects;
create policy subjects_read on public.subjects for select using (auth.role() = 'authenticated');
drop policy if exists subjects_write on public.subjects;
create policy subjects_write on public.subjects for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists lectures_read on public.lectures;
create policy lectures_read on public.lectures for select using (auth.role() = 'authenticated');
drop policy if exists lectures_write on public.lectures;
create policy lectures_write on public.lectures for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists resources_read on public.resources;
create policy resources_read on public.resources for select using (auth.role() = 'authenticated');
drop policy if exists resources_write on public.resources;
create policy resources_write on public.resources for all using (public.is_staff()) with check (public.is_staff());

-- بيانات الطالب الخاصة: صاحبها بس
drop policy if exists favorites_own on public.favorites;
create policy favorites_own on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists progress_own on public.progress;
create policy progress_own on public.progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists chat_own on public.chat_messages;
create policy chat_own on public.chat_messages for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists usage_own_read on public.ai_usage;
create policy usage_own_read on public.ai_usage for select using (user_id = auth.uid());

drop policy if exists exams_own on public.exams;
create policy exams_own on public.exams for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists sessions_own on public.study_sessions;
create policy sessions_own on public.study_sessions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists notes_own on public.research_notes;
create policy notes_own on public.research_notes for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============ بيانات تجريبية (اختياري، احذفها لو مش عايزها) ============

insert into public.subjects (name_ar, name_en, code, level, division, description, difficulty)
select * from (values
  ('كيمياء عامة', 'General Chemistry', 'CHEM101', 1, null, 'أساسيات الكيمياء العامة', 3),
  ('فيزياء عامة', 'General Physics', 'PHYS101', 1, null, 'ميكانيكا وحرارة وكهرباء', 4),
  ('تفاضل وتكامل', 'Calculus', 'MATH101', 1, null, 'النهايات والتفاضل والتكامل', 4),
  ('أساسيات الحاسب', 'Computer Basics', 'COMP101', 1, null, 'مقدمة في الحاسب والبرمجة', 2)
) as v(name_ar, name_en, code, level, division, description, difficulty)
where not exists (select 1 from public.subjects);

-- ============ تعيين نفسك أدمن ============
-- بعد ما تسجل حسابك في الموقع، شغل السطر ده (غير الإيميل بتاعك):
-- update public.profiles set role = 'admin'
-- where id = (select id from auth.users where email = 'your@email.com');
