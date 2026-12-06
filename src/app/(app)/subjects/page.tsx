import Link from "next/link";
import { requireUser } from "@/lib/auth";

export default async function SubjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string; q?: string }>;
}) {
  const { supabase, profile } = await requireUser();
  const sp = await searchParams;
  const level = Number(sp.level ?? profile?.level ?? 1);
  const q = (sp.q ?? "").trim();

  let query = supabase
    .from("subjects")
    .select("id, name_ar, name_en, code, division, description, difficulty")
    .eq("level", level)
    .order("name_ar");

  // نعرض مواد الشعبة بتاعته + المواد المشتركة
  if (profile?.division && Number(profile.level) === level) {
    query = query.or(`division.is.null,division.eq.${profile.division}`);
  }
  if (q) {
    // نشيل الرموز اللي ممكن تبوظ فلتر PostgREST
    const safe = q.replace(/[,()%*]/g, " ");
    query = query.or(`name_ar.ilike.%${safe}%,name_en.ilike.%${safe}%,code.ilike.%${safe}%`);
  }

  const { data: subjects } = await query;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">المواد</h1>

      <form className="flex flex-wrap gap-2" method="get">
        <select name="level" defaultValue={level} className="input w-auto">
          {[1, 2, 3, 4].map((l) => (
            <option key={l} value={l}>المستوى {l}</option>
          ))}
        </select>
        <input name="q" defaultValue={q} placeholder="ابحث باسم المادة أو الكود" className="input flex-1" />
        <button className="btn">بحث</button>
      </form>

      {subjects && subjects.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {subjects.map((s) => (
            <Link key={s.id} href={`/subjects/${s.id}`} className="card hover:border-brand-500">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-bold">{s.name_ar}</h2>
                {s.code && <span dir="ltr" className="text-xs text-slate-500">{s.code}</span>}
              </div>
              {s.name_en && <p dir="ltr" className="text-sm text-slate-500">{s.name_en}</p>}
              {s.description && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{s.description}</p>}
            </Link>
          ))}
        </div>
      ) : (
        <p className="card text-sm text-slate-500">مفيش مواد مطابقة لسه.</p>
      )}
    </div>
  );
}
