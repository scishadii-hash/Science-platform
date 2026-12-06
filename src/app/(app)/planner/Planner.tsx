"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Exam = {
  id: string;
  subject_name: string;
  exam_date: string;
  difficulty: number;
  lectures_count: number;
};
type Session = { minutes: number; created_at: string };

const BLOCK_MIN = 25;
const WORK_SEC = 25 * 60;
const BREAK_SEC = 5 * 60;

function parseLocal(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y, m - 1, day);
}
function startOfToday() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}
function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

// بيوزع عدد البلوكات على المواد حسب الأولوية بطريقة أكبر باقي
function distribute(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum === 0 || total === 0) return weights.map(() => 0);
  const raw = weights.map((w) => (w / sum) * total);
  const base = raw.map(Math.floor);
  let left = total - base.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac);
  for (const { i } of order) {
    if (left <= 0) break;
    base[i]++;
    left--;
  }
  return base;
}

function buildPlan(exams: Exam[], hoursPerDay: number) {
  const today = startOfToday();
  const blocksPerDay = Math.max(1, Math.floor((hoursPerDay * 60) / BLOCK_MIN));
  const days: { date: Date; items: { name: string; blocks: number; daysLeft: number }[] }[] = [];

  for (let i = 0; i < 7; i++) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    // بنذاكر لحد اليوم اللي قبل الامتحان
    const active = exams
      .map((e) => ({ e, daysLeft: Math.round((parseLocal(e.exam_date).getTime() - date.getTime()) / 86400000) }))
      .filter((x) => x.daysLeft >= 1);
    const weights = active.map((x) => (x.e.difficulty * x.e.lectures_count) / x.daysLeft);
    const blocks = distribute(blocksPerDay, weights);
    days.push({
      date,
      items: active
        .map((x, idx) => ({ name: x.e.subject_name, blocks: blocks[idx], daysLeft: x.daysLeft }))
        .filter((x) => x.blocks > 0),
    });
  }
  return days;
}

export default function Planner({
  userId,
  initialExams,
  initialSessions,
}: {
  userId: string;
  initialExams: Exam[];
  initialSessions: Session[];
}) {
  const [exams, setExams] = useState<Exam[]>(initialExams);
  const [sessions, setSessions] = useState<Session[]>(initialSessions);
  const [hours, setHours] = useState(4);
  const [form, setForm] = useState({ subject_name: "", exam_date: "", difficulty: 3, lectures_count: 10 });
  const [formError, setFormError] = useState<string | null>(null);

  const upcoming = useMemo(
    () => exams.filter((e) => parseLocal(e.exam_date) >= startOfToday()),
    [exams]
  );
  const plan = useMemo(() => buildPlan(upcoming, hours), [upcoming, hours]);

  async function addExam(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!form.subject_name.trim() || !form.exam_date) return setFormError("اكتب اسم المادة وتاريخ الامتحان.");
    if (parseLocal(form.exam_date) < startOfToday()) return setFormError("التاريخ ده عدى.");
    const supabase = createClient();
    const { data, error } = await supabase
      .from("exams")
      .insert({ ...form, subject_name: form.subject_name.trim(), user_id: userId })
      .select("id, subject_name, exam_date, difficulty, lectures_count")
      .single();
    if (error || !data) return setFormError("معرفناش نحفظ الامتحان. جرب تاني.");
    setExams((x) => [...x, data as Exam].sort((a, b) => a.exam_date.localeCompare(b.exam_date)));
    setForm({ subject_name: "", exam_date: "", difficulty: 3, lectures_count: 10 });
  }

  async function removeExam(id: string) {
    const supabase = createClient();
    const { error } = await supabase.from("exams").delete().eq("id", id).eq("user_id", userId);
    if (!error) setExams((x) => x.filter((e) => e.id !== id));
  }

  // ===== بومودورو =====
  const [phase, setPhase] = useState<"work" | "break">("work");
  const [secs, setSecs] = useState(WORK_SEC);
  const [running, setRunning] = useState(false);
  const [pomoSubject, setPomoSubject] = useState("");
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const subjectRef = useRef(pomoSubject);
  subjectRef.current = pomoSubject;

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSecs((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [running]);

  useEffect(() => {
    if (secs > 0) return;
    if (phaseRef.current === "work") {
      // خلصت جلسة مذاكرة: نسجلها
      const supabase = createClient();
      supabase
        .from("study_sessions")
        .insert({ user_id: userId, minutes: BLOCK_MIN, subject_name: subjectRef.current || null })
        .then(({ error }) => {
          if (!error) setSessions((s) => [...s, { minutes: BLOCK_MIN, created_at: new Date().toISOString() }]);
        });
      setPhase("break");
      setSecs(BREAK_SEC);
    } else {
      setPhase("work");
      setSecs(WORK_SEC);
      setRunning(false);
    }
  }, [secs, userId]);

  function resetTimer() {
    setRunning(false);
    setPhase("work");
    setSecs(WORK_SEC);
  }

  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");

  // ===== إحصائيات =====
  const stats = useMemo(() => {
    const today = startOfToday();
    const weekAgo = today.getTime() - 6 * 86400000;
    let week = 0;
    const days = new Set<string>();
    for (const s of sessions) {
      const d = new Date(s.created_at);
      days.add(dayKey(d));
      if (d.getTime() >= weekAgo) week += s.minutes;
    }
    let streak = 0;
    const cursor = new Date(today);
    // لو لسه مذاكرتش النهارده منبدأش العد من إمبارح
    if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    while (days.has(dayKey(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return { week, streak };
  }, [sessions]);

  const dayNames = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">منظم الوقت</h1>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="card text-center">
          <div className="text-3xl font-bold text-brand-600">{Math.round((stats.week / 60) * 10) / 10}</div>
          <div className="text-sm text-slate-500">ساعة مذاكرة آخر 7 أيام</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-bold text-brand-600">{stats.streak}</div>
          <div className="text-sm text-slate-500">يوم متتالي</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-bold text-brand-600">{upcoming.length}</div>
          <div className="text-sm text-slate-500">امتحان جاي</div>
        </div>
      </section>

      <section className="card space-y-4 text-center">
        <h2 className="font-bold">{phase === "work" ? "وقت المذاكرة" : "استراحة"}</h2>
        <div dir="ltr" className="text-6xl font-bold tabular-nums">{mm}:{ss}</div>
        <input className="input mx-auto max-w-xs" placeholder="بتذاكر إيه؟ (اختياري)" value={pomoSubject}
          onChange={(e) => setPomoSubject(e.target.value)} />
        <div className="flex justify-center gap-2">
          <button className="btn" onClick={() => setRunning((r) => !r)}>{running ? "إيقاف مؤقت" : "ابدأ"}</button>
          <button className="btn-outline" onClick={resetTimer}>إعادة</button>
        </div>
        <p className="text-xs text-slate-500">
          سيب الصفحة مفتوحة وانت بتذاكر. الجلسة بتتسجل لما الـ 25 دقيقة تخلص.
        </p>
      </section>

      <section className="card space-y-3">
        <h2 className="font-bold">ضيف امتحان</h2>
        <form onSubmit={addExam} className="grid gap-3 sm:grid-cols-2">
          <input className="input" placeholder="اسم المادة" value={form.subject_name}
            onChange={(e) => setForm({ ...form, subject_name: e.target.value })} />
          <input className="input" type="date" dir="ltr" value={form.exam_date}
            onChange={(e) => setForm({ ...form, exam_date: e.target.value })} />
          <label className="text-sm">
            الصعوبة (1 سهلة - 5 صعبة)
            <select className="input mt-1" value={form.difficulty}
              onChange={(e) => setForm({ ...form, difficulty: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className="text-sm">
            عدد المحاضرات
            <input className="input mt-1" type="number" min={1} max={100} value={form.lectures_count}
              onChange={(e) => setForm({ ...form, lectures_count: Math.max(1, Number(e.target.value) || 1) })} />
          </label>
          {formError && <p className="text-sm text-red-600 sm:col-span-2">{formError}</p>}
          <button className="btn sm:col-span-2">إضافة</button>
        </form>

        {exams.length > 0 && (
          <ul className="space-y-2 pt-2 text-sm">
            {exams.map((e) => (
              <li key={e.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800">
                <span>{e.subject_name} · {e.lectures_count} محاضرة · صعوبة {e.difficulty}</span>
                <span className="flex items-center gap-3">
                  <span dir="ltr" className="text-slate-500">{e.exam_date}</span>
                  <button onClick={() => removeExam(e.id)} className="text-red-600 hover:underline">حذف</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">خطة الأسبوع</h2>
          <label className="flex items-center gap-2 text-sm">
            ساعات المذاكرة في اليوم
            <input className="input w-20" type="number" min={1} max={12} value={hours}
              onChange={(e) => setHours(Math.min(12, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
        </div>

        {upcoming.length === 0 ? (
          <p className="text-sm text-slate-500">ضيف امتحاناتك فوق وهتظهرلك الخطة.</p>
        ) : (
          <div className="space-y-3">
            {plan.map((d) => (
              <div key={d.date.toISOString()} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <div className="mb-2 text-sm font-semibold">
                  {dayNames[d.date.getDay()]} · <span dir="ltr">{d.date.toLocaleDateString("en-GB")}</span>
                </div>
                {d.items.length === 0 ? (
                  <p className="text-sm text-slate-500">مفيش مذاكرة مجدولة.</p>
                ) : (
                  <ul className="space-y-1 text-sm">
                    {d.items.map((it) => (
                      <li key={it.name} className="flex justify-between">
                        <span>{it.name}</span>
                        <span className="text-slate-500">{it.blocks} × 25 دقيقة ({it.blocks * 25} د)</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-slate-500">
          الخطة بتتحسب كل مرة من النهارده، فلو فاتك يوم هتتوزع المذاكرة تلقائي على الأيام الجاية. التوزيع بيعتمد على الصعوبة وعدد المحاضرات وقرب الامتحان.
        </p>
      </section>
    </div>
  );
}