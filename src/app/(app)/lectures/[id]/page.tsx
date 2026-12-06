import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import LectureActions from "./LectureActions";

export default async function LecturePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireUser();

  const { data: lecture } = await supabase
    .from("lectures")
    .select("id, title, content, kind, subject_id, subjects(name_ar)")
    .eq("id", id)
    .single();
  if (!lecture) notFound();

  const [{ data: resources }, { data: fav }, { data: prog }] = await Promise.all([
    supabase.from("resources").select("id, title, type, url").eq("lecture_id", id),
    supabase.from("favorites").select("lecture_id").eq("user_id", user.id).eq("lecture_id", id).maybeSingle(),
    supabase.from("progress").select("lecture_id").eq("user_id", user.id).eq("lecture_id", id).maybeSingle(),
  ]);

  const subjectName = (lecture as any).subjects?.name_ar as string | undefined;

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/subjects/${lecture.subject_id}`} className="text-sm text-brand-600 hover:underline">
          ← {subjectName ?? "المادة"}
        </Link>
        <h1 className="mt-2 text-2xl font-bold">{lecture.title}</h1>
      </div>

      <LectureActions lectureId={lecture.id} userId={user.id} initialFav={!!fav} initialDone={!!prog} />

      <article className="card whitespace-pre-wrap leading-8">
        {lecture.content || "لسه مفيش شرح للمحاضرة دي."}
      </article>

      {resources && resources.length > 0 && (
        <section>
          <h2 className="mb-3 font-bold">مرفقات المحاضرة</h2>
          <ul className="space-y-2">
            {resources.map((r) => (
              <li key={r.id} className="card py-3">
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline">
                  {r.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link href={`/assistant?subject=${lecture.subject_id}`} className="btn">اشرحلي النقطة دي بالمساعد الذكي</Link>
    </div>
  );
}
