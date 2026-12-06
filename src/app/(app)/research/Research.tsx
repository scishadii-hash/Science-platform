"use client";

import { useEffect, useState } from "react";

type Note = { id: string; topic: string; summary: string; created_at: string };

export default function Research({ initialNotes }: { initialNotes: Note[] }) {
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<{ topic: string; summary: string } | null>(null);
  const [notes, setNotes] = useState<Note[]>(initialNotes);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("science:research:notes");
      if (saved) setNotes(JSON.parse(saved));
    } catch { /* تجاهل البيانات المحلية التالفة */ }
  }, []);

  useEffect(() => {
    localStorage.setItem("science:research:notes", JSON.stringify(notes));
  }, [notes]);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim() || loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حصلت مشكلة.");
      const entry = { topic: topic.trim(), summary: data.summary as string };
      setCurrent(entry);
      setNotes((items) => [{ id: crypto.randomUUID(), ...entry, created_at: new Date().toISOString() }, ...items].slice(0, 30));
      setTopic("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصلت مشكلة.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold print:hidden">الأبحاث والمصادر</h1>
      <form onSubmit={run} className="card flex flex-col gap-3 print:hidden sm:flex-row">
        <input className="input flex-1" value={topic} maxLength={300}
          onChange={(e) => setTopic(e.target.value)} placeholder="اكتب موضوع علمي، مثال: Photosynthesis light reactions" />
        <button className="btn" disabled={loading || !topic.trim()}>{loading ? "جاري التجهيز..." : "جهّز الملخص"}</button>
      </form>
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300 print:hidden">{error}</p>}
      {current && (
        <article className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">{current.topic}</h2>
            <button onClick={() => window.print()} className="btn-outline print:hidden">طباعة / حفظ كـ PDF</button>
          </div>
          <div className="whitespace-pre-wrap text-sm leading-7">{current.summary}</div>
        </article>
      )}
      <section className="print:hidden">
        <h2 className="mb-3 font-bold">أبحاثك السابقة</h2>
        {notes.length === 0 ? <p className="card text-sm text-slate-500">لسه مجهزتش أي بحث.</p> : (
          <ul className="space-y-2">
            {notes.map((n) => (
              <li key={n.id} className="card py-3">
                <button className="w-full text-start font-semibold text-brand-600 hover:underline" onClick={() => setCurrent({ topic: n.topic, summary: n.summary })}>{n.topic}</button>
                <div dir="ltr" className="text-start text-xs text-slate-500">{new Date(n.created_at).toLocaleDateString("en-GB")}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-xs text-slate-500 print:hidden">الملخص ده نقطة بداية. راجع دايماً المصادر الأصلية والكتب قبل ما تعتمد عليه.</p>
    </div>
  );
}
