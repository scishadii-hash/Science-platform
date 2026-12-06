import { requireUser } from "@/lib/auth";
import { FREE_LIMIT, PREMIUM_LIMIT, getPlan } from "@/lib/ai";

export default async function SupportPage() {
  const { supabase, user } = await requireUser();
  const plan = await getPlan(supabase, user.id);

  const price = process.env.NEXT_PUBLIC_PREMIUM_PRICE;
  const payment = process.env.NEXT_PUBLIC_PAYMENT_INFO;
  const url = process.env.NEXT_PUBLIC_SUPPORT_URL;
  const safeUrl = url && (url.startsWith("https://") || url.startsWith("http://")) ? url : null;

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <h1 className="text-2xl font-bold">الاشتراك والدعم</h1>

      <div className="card space-y-2 text-sm">
        <div className="font-bold">
          خطتك الحالية: {plan.premium ? "مشترك ⭐" : "مجاني"}
        </div>
        {plan.premium && plan.until && (
          <p className="text-slate-600 dark:text-slate-300">
            الاشتراك شغال لحد <span dir="ltr">{plan.until.toLocaleDateString("en-GB")}</span>
          </p>
        )}
      </div>

      <div className="card space-y-3 text-sm leading-7">
        <h2 className="font-bold">إيه الفرق؟</h2>
        <ul className="list-disc space-y-1 ps-5">
          <li>المجاني: كل المحتوى والمنظم والأبحاث، والمساعد الذكي لحد {FREE_LIMIT} طلبات في اليوم.</li>
          <li>المشترك: المساعد الذكي لحد {PREMIUM_LIMIT} طلب في اليوم.</li>
        </ul>
        <p className="text-slate-600 dark:text-slate-300">
          الطلب = رسالة للمساعد، أو تلخيص ملف، أو تجهيز بحث. العداد بيتصفر كل يوم.
        </p>
      </div>

      {!plan.premium && (
        <div className="card space-y-3 text-sm leading-7">
          <h2 className="font-bold">طريقة الاشتراك</h2>
          {price && <p>السعر: <span className="font-semibold">{price}</span></p>}
          {payment ? (
            <p className="whitespace-pre-wrap">{payment}</p>
          ) : (
            <p className="rounded-xl bg-slate-100 p-3 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              طريقة الدفع لسه متضافتش.
            </p>
          )}
          <p className="text-slate-600 dark:text-slate-300">
            إيميل حسابك: <span dir="ltr" className="font-semibold">{user.email}</span>. ابعته مع إثبات التحويل، والاشتراك بيتفعل يدوي في أقرب وقت.
          </p>
        </div>
      )}

      {safeUrl && (
        <div className="card space-y-3 text-sm">
          <p>ولو حابب تدعم المنصة بدون اشتراك، الدعم اختياري تماماً.</p>
          <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="btn">ادعم المنصة</a>
        </div>
      )}
    </div>
  );
}
