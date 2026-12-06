"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);
    // بنعرض نفس الرسالة في كل الحالات عشان محدش يعرف مين مسجل ومين لأ
    setSent(true);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-10">
      <div className="card w-full space-y-5">
        <h1 className="text-center text-2xl font-bold">نسيت كلمة المرور</h1>
        {sent ? (
          <div className="space-y-3 text-center text-sm">
            <p>لو الإيميل ده مسجل عندنا، هيوصلك رابط لتغيير كلمة المرور خلال دقايق.</p>
            <Link href="/login" className="btn">رجوع لتسجيل الدخول</Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="email">الإيميل</label>
              <input id="email" type="email" required dir="ltr" className="input" value={email}
                onChange={(e) => setEmail(e.target.value)} />
            </div>
            <button className="btn w-full" disabled={loading}>
              {loading ? "جاري الإرسال..." : "ابعت رابط الاسترجاع"}
            </button>
            <p className="text-center text-sm">
              <Link href="/login" className="text-brand-600 hover:underline">رجوع</Link>
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
