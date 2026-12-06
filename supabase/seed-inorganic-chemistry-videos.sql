-- Science Platform: Inorganic Chemistry YouTube playlist
-- Run once in Supabase SQL Editor. This adds 10 lectures and 14 video links.
-- It matches an existing subject by English or Arabic name and stops if the match is ambiguous.
do $$
declare
  v_subject_id uuid;
  v_lecture_id uuid;
  v_title text;
  v_position integer;
  v_part integer;
  v_video_title text;
  v_url text;
  v_videos jsonb := '[
    {"lecture":1,"part":1,"title":"Lecture 1 Part 1","url":"https://www.youtube.com/watch?v=ARmrjbRgqdU"},
    {"lecture":1,"part":2,"title":"Lecture 1 Part 2","url":"https://www.youtube.com/watch?v=0OSrdUaHbS8"},
    {"lecture":2,"part":1,"title":"Lecture 2 Part 1","url":"https://www.youtube.com/watch?v=hDsimVA5T6I"},
    {"lecture":2,"part":2,"title":"Lecture 2 Part 2","url":"https://www.youtube.com/watch?v=4HUeqeIfg4s"},
    {"lecture":3,"part":1,"title":"Lecture 3 Part 1","url":"https://www.youtube.com/watch?v=67FDk9DCjV4"},
    {"lecture":3,"part":2,"title":"Lecture 3 Part 2","url":"https://www.youtube.com/watch?v=VDZehGpljbk"},
    {"lecture":4,"part":1,"title":"Lecture 4","url":"https://www.youtube.com/watch?v=PI5iMn8DciU"},
    {"lecture":5,"part":1,"title":"Lecture 5","url":"https://www.youtube.com/watch?v=yUU61es5MQk"},
    {"lecture":6,"part":1,"title":"Lecture 6","url":"https://www.youtube.com/watch?v=tR-Zq3mczXU"},
    {"lecture":7,"part":1,"title":"Lecture 7","url":"https://www.youtube.com/watch?v=1QkwvtvesxM"},
    {"lecture":8,"part":1,"title":"Lecture 8 Part 1","url":"https://www.youtube.com/watch?v=gTLovlsGpIU"},
    {"lecture":8,"part":2,"title":"Lecture 8 Part 2","url":"https://www.youtube.com/watch?v=lgB4oUd4UpQ"},
    {"lecture":9,"part":1,"title":"Lecture 9","url":"https://www.youtube.com/watch?v=qQIPzMxo98I"},
    {"lecture":10,"part":1,"title":"Lecture 10","url":"https://www.youtube.com/watch?v=eS1obAtaqA8"}
  ]'::jsonb;
  v_lecture_titles text[] := array[
    'Lecture 1','Lecture 2','Lecture 3','Lecture 4','Lecture 5',
    'Lecture 6','Lecture 7','Lecture 8','Lecture 9','Lecture 10'
  ];
begin
  select id into v_subject_id
  from public.subjects
  where lower(coalesce(name_en,'')) like '%inorganic%'
     or lower(coalesce(name_en,'')) like '%chemistry inorganic%'
     or lower(coalesce(name_ar,'')) like '%غير عضوية%'
  order by created_at
  limit 2;

  if v_subject_id is null then
    raise exception 'No Inorganic Chemistry subject found. Create the subject first, then run this script again.';
  end if;

  if (select count(*) from public.subjects
      where lower(coalesce(name_en,'')) like '%inorganic%'
         or lower(coalesce(name_en,'')) like '%chemistry inorganic%'
         or lower(coalesce(name_ar,'')) like '%غير عضوية%') > 1 then
    raise exception 'More than one Inorganic Chemistry subject found. Rename or identify the correct subject before running this script.';
  end if;

  for v_position in 1..10 loop
    v_title := v_lecture_titles[v_position];
    select id into v_lecture_id
    from public.lectures
    where subject_id = v_subject_id and lower(title) = lower(v_title)
    limit 1;

    if v_lecture_id is null then
      insert into public.lectures (subject_id, title, position, kind, content)
      values (v_subject_id, v_title, v_position, 'theory', 'Recorded lecture videos are listed below.')
      returning id into v_lecture_id;
    else
      update public.lectures set position = v_position
      where id = v_lecture_id;
    end if;

    for v_video_title, v_url, v_part in
      select x->>'title', x->>'url', (x->>'part')::integer
      from jsonb_array_elements(v_videos) x
      where (x->>'lecture')::integer = v_position
    loop
      if not exists (
        select 1 from public.resources
        where lecture_id = v_lecture_id and url = v_url
      ) then
        insert into public.resources (subject_id, lecture_id, title, type, url)
        values (v_subject_id, v_lecture_id, v_video_title, 'video', v_url);
      end if;
    end loop;
  end loop;
end $$;
