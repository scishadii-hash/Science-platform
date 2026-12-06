import Link from "next/link";

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-500 p-7 text-white">
        <p className="text-sm opacity-90">أهلاً بيك في</p>
        <h1 className="mt-2 text-3xl font-bold">منصة كلية العلوم</h1>
        <p className="mt-3 max-w-xl text-sm leading-7 opacity-95">
          محاضراتك وموادك ومصادرك الدراسية في مكان واحد. افتح المنصة وابدأ مذاكرتك مباشرة من غير تسجيل.
        </p>
        <Link href="/subjects" className="mt-5 inline-flex rounded-xl bg-white px-5 py-3 font-semibold text-brand-700">
          تصفح المواد
        </Link>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/subjects" className="card hover:border-brand-500">
          <h2 className="font-bold">المواد والمحاضرات</h2>
          <p className="mt-2 text-sm text-slate-500">شوف المواد وافتح المحاضرات والفيديوهات والملفات.</p>
        </Link>
        <Link href="/planner" className="card hover:border-brand-500">
          <h2 className="font-bold">منظم الوقت</h2>
          <p className="mt-2 text-sm text-slate-500">رتب مذاكرتك واستخدم مؤقت بومودورو.</p>
        </Link>
        <Link href="/research" className="card hover:border-brand-500">
          <h2 className="font-bold">الأبحاث والمصادر</h2>
          <p className="mt-2 text-sm text-slate-500">مساحة للأبحاث والملخصات العلمية.</p>
        </Link>
      </div>
      <p className="text-center text-xs text-slate-500">بيانات الاستخدام الشخصية تُحفظ على نفس الجهاز فقط.</p>
    </div>
  );
}
