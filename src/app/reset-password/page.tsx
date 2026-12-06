"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("كلمة المرور لازم تكون 8 على الأقل.");
    if (password !== confirm) return setError("كلمتين المرور مش متطابقين.");
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return setError("معرفناش نغير كلمة المرور. اطلب رابط جديد وجرب تاني.");
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-10">
      <form onSubmit={onSubmit} className="card w-full space-y-4">
        <h1 className="text-center text-2xl font-bold">كلمة مرور جديدة</h1>
        <div>
          <label className="label" htmlFor="p1">كلمة المرور الجديدة</label>
          <input id="p1" type="password" required dir="ltr" className="input" value={password}
            onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </div>
        <div>
          <label className="label" htmlFor="p2">تأكيد كلمة المرور</label>
          <input id="p2" type="password" required dir="ltr" className="input" value={confirm}
            onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        </div>
        {error && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>
        )}
        <button className="btn w-full" disabled={loading}>{loading ? "جاري الحفظ..." : "حفظ"}</button>
      </form>
    </main>
  );
}
