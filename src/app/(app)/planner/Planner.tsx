"use client";

import { useEffect, useMemo, useState } from "react";

type Exam = { id: string; subject_name: string; exam_date: string; difficulty: number; lectures_count: number };
type Session = { minutes: number; created_at: string };

const WORK = 25 * 60;
const BREAK = 5 * 60;
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const parseDate = (s: string) => { const [y,m,d] = s.split("-").map(Number); return new Date(y,m-1,d); };

export default function Planner() {
  const [ready, setReady] = useState(false);
  const [exams, setExams] = useState<Exam[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [hours, setHours] = useState(4);
  const [subject, setSubject] = useState("");
  const [date, setDate] = useState("");
  const [difficulty, setDifficulty] = useState(3);
  const [lectures, setLectures] = useState(10);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<"work"|"break">("work");
  const [seconds, setSeconds] = useState(WORK);
  const [running, setRunning] = useState(false);
  const [pomoSubject, setPomoSubject] = useState("");

  useEffect(() => {
    try {
      const savedExams = localStorage.getItem("science:planner:exams");
      const savedSessions = localStorage.getItem("science:planner:sessions");
      if (savedExams) setExams(JSON.parse(savedExams));
      if (savedSessions) setSessions(JSON.parse(savedSessions));
    } catch { /* تجاهل البيانات المحلية التالفة */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem("science:planner:exams", JSON.stringify(exams));
    localStorage.setItem("science:planner:sessions", JSON.stringify(sessions));
  }, [ready, exams, sessions]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (seconds > 0) return;
    if (phase === "work") {
      setSessions((items) => [...items, { minutes: 25, created_at: new Date().toISOString() }]);
      setPhase("break");
      setSeconds(BREAK);
    } else {
      setPhase("work");
      setSeconds(WORK);
      setRunning(false);
    }
  }, [seconds, phase]);

  function addExam(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!subject.trim() || !date) return setError("اكتب اسم المادة وتاريخ الامتحان.");
    if (parseDate(date) < today()) return setError("اختار تاريخ النهارده أو تاريخ بعده.");
    setExams((items) => [...items, {
      id: crypto.randomUUID(), subject_name: subject.trim(), exam_date: date,
      difficulty, lectures_count: lectures,
    }].sort((a,b) => a.exam_date.localeCompare(b.exam_date)));
    setSubject(""); setDate(""); setDifficulty(3); setLectures(10);
  }

  const upcoming = useMemo(() => exams.filter((e) => parseDate(e.exam_date) >= today()), [exams]);
  const weekMinutes = sessions.filter((s) => Date.now() - new Date(s.created_at).getTime() <= 7*86400000)
    .reduce((sum,s) => sum + s.minutes, 0);
  const mm = String(Math.floor(seconds / 60)).padStart(2,"0");
  const ss = String(seconds % 60).padStart(2,"0");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">منظم الوقت</h1>
      <p className="text-xs text-slate-500">الامتحانات وساعات المذاكرة محفوظة على الجهاز ده فقط.</p>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="card text-center"><div className="text-3xl font-bold text-brand-600">{Math.round(weekMinutes/60*10)/10}</div><div className="text-sm text-slate-500">ساعة مذاكرة آخر 7 أيام</div></div>
        <div className="card text-center"><div className="text-3xl font-bold text-brand-600">{sessions.length}</div><div className="text-sm text-slate-500">جلسة مذاكرة مسجلة</div></div>
        <div className="card text-center"><div className="text-3xl font-bold text-brand-600">{upcoming.length}</div><div className="text-sm text-slate-500">امتحان قادم</div></div>
      </section>

      <section className="card space-y-4 text-center">
        <h2 className="font-bold">{phase === "work" ? "وقت المذاكرة" : "وقت الاستراحة"}</h2>
        <div dir="ltr" className="text-6xl font-bold tabular-nums">{mm}:{ss}</div>
        <input className="input mx-auto max-w-xs" placeholder="بتذاكر إيه؟ (اختياري)" value={pomoSubject} onChange={(e) => setPomoSubject(e.target.value)} />
        <div className="flex justify-center gap-2">
          <button className="btn" onClick={() => setRunning((v) => !v)}>{running ? "إيقاف مؤقت" : "ابدأ"}</button>
          <button className="btn-outline" onClick={() => { setRunning(false); setPhase("work"); setSeconds(WORK); }}>إعادة</button>
        </div>
        <p className="text-xs text-slate-500">جلسة المذاكرة 25 دقيقة وبعدها استراحة 5 دقائق.</p>
      </section>

      <section className="card space-y-3">
        <h2 className="font-bold">ضيف امتحان</h2>
        <form onSubmit={addExam} className="grid gap-3 sm:grid-cols-2">
          <input className="input" placeholder="اسم المادة" value={subject} onChange={(e) => setSubject(e.target.value)} />
          <input className="input" type="date" dir="ltr" value={date} onChange={(e) => setDate(e.target.value)} />
          <label className="text-sm">الصعوبة
            <select className="input mt-1" value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))}>{[1,2,3,4,5].map((n) => <option key={n} value={n}>{n}</option>)}</select>
          </label>
          <label className="text-sm">عدد المحاضرات
            <input className="input mt-1" type="number" min={1} max={100} value={lectures} onChange={(e) => setLectures(Math.max(1, Number(e.target.value)||1))} />
          </label>
          {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}
          <button className="btn sm:col-span-2">إضافة الامتحان</button>
        </form>
        {exams.length > 0 && <ul className="space-y-2 text-sm">{exams.map((exam) => (
          <li key={exam.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
            <span>{exam.subject_name} · {exam.lectures_count} محاضرة · صعوبة {exam.difficulty}</span>
            <span className="flex items-center gap-3"><span dir="ltr">{exam.exam_date}</span><button className="text-red-600" onClick={() => setExams((items) => items.filter((x) => x.id !== exam.id))}>حذف</button></span>
          </li>
        ))}</ul>}
      </section>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">خطة الأسبوع</h2><label className="text-sm">ساعات يوميًا <input className="input ms-2 w-20" type="number" min={1} max={12} value={hours} onChange={(e) => setHours(Math.min(12,Math.max(1,Number(e.target.value)||1)))} /></label></div>
        {upcoming.length === 0 ? <p className="text-sm text-slate-500">ضيف امتحاناتك عشان نرتب خطة المذاكرة.</p> : Array.from({length:7},(_,i) => {
          const day = new Date(today()); day.setDate(day.getDate()+i);
          const relevant = upcoming.filter((e) => parseDate(e.exam_date) >= day);
          const totalWeight = relevant.reduce((sum,e) => sum + e.difficulty*e.lectures_count/Math.max(1,Math.ceil((parseDate(e.exam_date).getTime()-day.getTime())/86400000)),0);
          return <div key={i} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"><div className="mb-2 text-sm font-semibold">{day.toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"})}</div>{relevant.length===0 ? <p className="text-xs text-slate-500">مفيش امتحانات محتاجة مذاكرة.</p> : <ul className="space-y-1 text-sm">{relevant.map((e) => { const w=e.difficulty*e.lectures_count/Math.max(1,Math.ceil((parseDate(e.exam_date).getTime()-day.getTime())/86400000)); const mins=Math.round((hours*60*w/Math.max(totalWeight,1))/5)*5; return <li key={e.id} className="flex justify-between gap-2"><span>{e.subject_name}</span><span className="text-slate-500">{mins} دقيقة</span></li>; })}</ul>}</div>;
        })}
      </section>
    </div>
  );
}
