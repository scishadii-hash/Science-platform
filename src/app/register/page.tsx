"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import GoogleButton from "@/components/GoogleButton";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("كلمة المرور لازم تكون 8 حروف أو أرقام على الأقل.");
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/profile`,
      },
    });
    setLoading(false);
    if (error) {
      const message = error.message.toLowerCase().includes("already")
        ? "الإيميل ده مسجل قبل كده. جرب تسجل دخول."
        : `فشل التسجيل من Supabase: ${error.message}`;
      setError(message);
      return;
    }
    // لو الإيميل متسجل بالفعل Supabase بترجع identities فاضية
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setError("الإيميل ده مسجل قبل كده. جرب تسجل دخول.");
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center px-4">
        <div className="card w-full space-y-3 text-center">
          <h1 className="text-xl font-bold">اتبعتلك رسالة تأكيد</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            افتح الإيميل <span dir="ltr" className="font-semibold">{email}</span> واضغط على رابط التأكيد، وبعدها تقدر تدخل.
            لو ملقيتهاش بص في Spam.
          </p>
          <Link href="/login" className="btn">رجوع لتسجيل الدخول</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-10">
      <div className="card w-full space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-bold">إنشاء حساب</h1>
          <p className="mt-1 text-sm text-slate-500">ابدأ رحلتك في كلية العلوم</p>
        </div>

        <GoogleButton next="/profile" />

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          أو
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="name">الاسم</label>
            <input id="name" required className="input" value={fullName}
              onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
          </div>
          <div>
            <label className="label" htmlFor="email">الإيميل</label>
            <input id="email" type="email" required dir="ltr" className="input" value={email}
              onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="password">كلمة المرور</label>
            <input id="password" type="password" required minLength={8} dir="ltr" className="input"
              value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>
          )}

          <button className="btn w-full" disabled={loading}>
            {loading ? "جاري التسجيل..." : "تسجيل"}
          </button>
        </form>

        <p className="text-center text-sm">
          عندك حساب؟ <Link href="/login" className="text-brand-600 hover:underline">سجل دخول</Link>
        </p>
      </div>
    </main>
  );
}
