import Link from "next/link";
import { requireUser } from "@/lib/auth";

export default async function Dashboard() {
  const { supabase, user, profile } = await requireUser();

  const [{ count: doneCount }, { data: favs }, { data: exams }] = await Promise.all([
    supabase.from("progress").select("*", { count: "exact", head: true }).eq("user_id", user.id),
    supabase
      .from("favorites")
      .select("lecture_id, lectures(id, title, subject_id)")
      .eq("user_id", user.id)
      .limit(5),
    supabase
      .from("exams")
      .select("id, subject_name, exam_date")
      .eq("user_id", user.id)
      .gte("exam_date", new Date().toISOString().slice(0, 10))
      .order("exam_date")
      .limit(3),
  ]);

  const needsProfile = !profile?.level || !profile?.division;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">أهلاً {profile?.full_name ?? ""} 👋</h1>

      {needsProfile && (
        <div className="card border-amber-300 bg-amber-50 dark:bg-amber-950/30">
          <p className="text-sm">كمل بياناتك (المستوى والشعبة) عشان نعرضلك مواد مستواك.</p>
          <Link href="/profile" className="btn mt-3">كمل البروفايل</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card text-center">
          <div className="text-3xl font-bold text-brand-600">{doneCount ?? 0}</div>
          <div className="text-sm text-slate-500">محاضرة خلصتها</div>
        </div>
        <Link href="/subjects" className="card text-center hover:border-brand-500">
          <div className="text-lg font-bold">المواد</div>
          <div className="text-sm text-slate-500">اتصفح محاضرات مستواك</div>
        </Link>
        <Link href="/assistant" className="card text-center hover:border-brand-500">
          <div className="text-lg font-bold">المساعد الذكي</div>
          <div className="text-sm text-slate-500">اسأل أو اطلب أسئلة تدريب</div>
        </Link>
      </div>

      <section className="card">
        <h2 className="mb-3 font-bold">أقرب امتحاناتك</h2>
        {exams && exams.length > 0 ? (
          <ul className="space-y-2 text-sm">
            {exams.map((e) => (
              <li key={e.id} className="flex justify-between">
                <span>{e.subject_name}</span>
                <span dir="ltr" className="text-slate-500">{e.exam_date}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">
            مفيش امتحانات متسجلة. <Link href="/planner" className="text-brand-600 hover:underline">ضيف من المنظم</Link>
          </p>
        )}
      </section>

      <section className="card">
        <h2 className="mb-3 font-bold">المفضلة</h2>
        {favs && favs.length > 0 ? (
          <ul className="space-y-2 text-sm">
            {favs.map((f: any) => (
              <li key={f.lecture_id}>
                <Link className="text-brand-600 hover:underline" href={`/lectures/${f.lectures?.id}`}>
                  {f.lectures?.title}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">لسه مضفتش محاضرات للمفضلة.</p>
        )}
      </section>
    </div>
  );
}
