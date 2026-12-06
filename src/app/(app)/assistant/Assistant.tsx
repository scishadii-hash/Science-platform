"use client";

import { useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };
type Subject = { id: string; name_ar: string; level: number };

export default function Assistant({
  subjects,
  defaultSubject,
  initialMessages,
  dailyLimit,
  userLevel,
}: {
  subjects: Subject[];
  defaultSubject: string;
  initialMessages: Msg[];
  dailyLimit: number;
  userLevel: number;
}) {
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [input, setInput] = useState("");
  const [subjectId, setSubjectId] = useState(defaultSubject);
  const [mode, setMode] = useState<"chat" | "explain" | "quiz">("explain");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [summarizing, setSummarizing] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    setError(null);
    setInput("");
    setMessages((m) => [...m, { role: "user", content: text }]);
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, subjectId: subjectId || null, mode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حصلت مشكلة.");
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
      setRemaining(data.remaining);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصلت مشكلة.");
    } finally {
      setLoading(false);
    }
  }

  async function summarize(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setSummary(null);
    setSummarizing(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/summarize", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حصلت مشكلة.");
      setSummary(data.summary);
      setRemaining(data.remaining);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصلت مشكلة.");
    } finally {
      setSummarizing(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">المساعد الذكي</h1>
        <span className="text-xs text-slate-500">
          {remaining !== null ? `باقي ${remaining} رسالة النهارده` : `الحد اليومي ${dailyLimit} رسالة`}
        </span>
      </div>

      <div className="card grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="subject">المادة (اختياري)</label>
          <select id="subject" className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">من غير مادة محددة</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.level === userLevel ? "★ " : ""}م{s.level} - {s.name_ar}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="mode">عايز إيه؟</label>
          <select id="mode" className="input" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
            <option value="explain">شرح نقطة</option>
            <option value="quiz">أسئلة تدريب</option>
            <option value="chat">محادثة عادية</option>
          </select>
        </div>
      </div>

      <div className="card space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="btn-outline cursor-pointer">
            {summarizing ? "جاري التلخيص..." : "لخص ملف PDF"}
            <input type="file" accept="application/pdf" className="hidden" onChange={summarize} disabled={summarizing} />
          </label>
          <span className="text-xs text-slate-500">أقصى حجم 10 ميجا</span>
        </div>
        {summary && (
          <div className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-7 dark:bg-slate-800">{summary}</div>
        )}
      </div>

      <div className="card h-[55vh] space-y-3 overflow-y-auto">
        {messages.length === 0 && (
          <p className="text-center text-sm text-slate-500">
            اسأل عن أي نقطة في المنهج، أو اختار "أسئلة تدريب" واكتب اسم الموضوع.
          </p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-start" : "flex justify-end"}>
            <div
              className={
                "max-w-[90%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm leading-7 " +
                (m.role === "user"
                  ? "bg-brand-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800")
              }
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && <p className="text-sm text-slate-500">بيكتب...</p>}
        <div ref={bottomRef} />
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>
      )}

      <form onSubmit={send} className="flex gap-2">
        <textarea
          className="input flex-1"
          rows={2}
          maxLength={4000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="اكتب سؤالك هنا..."
        />
        <button className="btn" disabled={loading || !input.trim()}>ابعت</button>
      </form>

      <p className="text-xs text-slate-500">
        المساعد ممكن يغلط. راجع المعلومات المهمة من المحاضرات والكتب.
      </p>
    </div>
  );
}