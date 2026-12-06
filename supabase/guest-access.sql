-- Anonymous read access for the public academic library.
-- Run once in Supabase SQL Editor after deploying the guest-access version.

drop policy if exists subjects_read on public.subjects;
create policy subjects_read on public.subjects
  for select to anon, authenticated using (true);

drop policy if exists lectures_read on public.lectures;
create policy lectures_read on public.lectures
  for select to anon, authenticated using (true);

drop policy if exists resources_read on public.resources;
create policy resources_read on public.resources
  for select to anon, authenticated using (true);

grant select on public.subjects, public.lectures, public.resources to anon, authenticated;
