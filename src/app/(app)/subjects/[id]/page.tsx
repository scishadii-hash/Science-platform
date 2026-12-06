import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";

const typeLabel: Record<string, string> = {
  pdf: "PDF", video: "فيديو", link: "رابط", exam: "امتحان سابق",
};

export default async function SubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data: subject } = await supabase.from("subjects").select("*").eq("id", id).single();
  if (!subject) notFound();

  const [{ data: lectures }, { data: resources }] = await Promise.all([
    supabase.from("lectures").select("id, title, kind, position").eq("subject_id", id).order("position"),
    supabase.from("resources").select("id, title, type, url").eq("subject_id", id).order("created_at"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/subjects" className="text-sm text-brand-600 hover:underline">← كل المواد</Link>
        <h1 className="mt-2 text-2xl font-bold">{subject.name_ar}</h1>
        {subject.name_en && <p dir="ltr" className="text-slate-500">{subject.name_en}</p>}
      </div>
      <p className="text-sm text-slate-500">عدد المحاضرات: {lectures?.length ?? 0}</p>
      <section>
        <h2 className="mb-3 font-bold">المحاضرات</h2>
        {lectures && lectures.length > 0 ? (
          <ul className="space-y-2">
            {lectures.map((l) => (
              <li key={l.id}>
                <Link href={`/lectures/${l.id}`} className="card flex items-center justify-between py-3 hover:border-brand-500">
                  <span>{l.position}. {l.title}</span>
                  {l.kind === "practical" && <span className="rounded-lg bg-sky-100 px-2 py-0.5 text-xs text-sky-800">عملي</span>}
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="card text-sm text-slate-500">لسه مفيش محاضرات متضافة.</p>}
      </section>
      <section>
        <h2 className="mb-3 font-bold">ملفات وروابط</h2>
        {resources && resources.length > 0 ? (
          <ul className="space-y-2">
            {resources.map((r) => (
              <li key={r.id} className="card flex items-center justify-between py-3">
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline">{r.title}</a>
                <span className="text-xs text-slate-500">{typeLabel[r.type] ?? r.type}</span>
              </li>
            ))}
          </ul>
        ) : <p className="card text-sm text-slate-500">مفيش ملفات لسه.</p>}
      </section>
    </div>
  );
}
