
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function GoogleButton({ next = "/dashboard" }: { next?: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setError(null);

    // اختبار مؤقت: عرض عنوان Supabase المستخدم فعليًا
    setError("Supabase URL: " + process.env.NEXT_PUBLIC_SUPABASE_URL);
    return;

    // تسجيل الدخول الأصلي (هنفعّله بعد الاختبار)
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      setError("إعدادات Supabase العامة غير موجودة في نسخة الموقع المنشورة.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error: authError } =
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
          },
        });

      if (authError) {
        setError(`تعذر بدء تسجيل Google: ${authError.message}`);
        setLoading(false);
        return;
      }

      if (!data.url) {
        setError("Supabase لم يرجع رابط تسجيل Google.");
        setLoading(false);
        return;
      }

      window.location.assign(data.url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "حدث خطأ غير معروف أثناء تسجيل Google."
      );
      setLoading(false);
    }
  }

  return (
    <div className="w-full space-y-2">
      <button
        type="button"
        onClick={signIn}
        disabled={loading}
        className="btn-outline w-full gap-2"
      >
        {loading ? "جاري التحويل إلى Google..." : "الدخول بحساب جوجل"}
      </button>

      {error && (
        <p
          role="alert"
          dir="ltr"
          className="break-all rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {error}
        </p>
      )}
    </div>
  );
}
