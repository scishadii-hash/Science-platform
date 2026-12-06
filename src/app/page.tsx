import Link from "next/link";

const features = [
  { t: "شرح ومذكرات", d: "محاضرات كل مادة ومعاها ملخصات PDF وفيديوهات وامتحانات سابقة في مكان واحد." },
  { t: "مساعد ذكي", d: "يشرحلك أي نقطة، ويعملك أسئلة تدريب، ويلخصلك ملف PDF." },
  { t: "منظم وقت", d: "حط مواعيد امتحاناتك وخد جدول مذاكرة يومي مع مؤقت بومودورو." },
  { t: "أبحاث ومصادر", d: "اكتب أي موضوع علمي وخد ملخص مرتب وكلمات بحث توصلك للمصادر." },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="flex items-center justify-between">
        <span className="text-xl font-bold text-brand-700 dark:text-brand-500">منصة كلية العلوم</span>
        <nav className="flex gap-2">
          <Link href="/login" className="btn-outline">دخول</Link>
          <Link href="/register" className="btn">إنشاء حساب</Link>
        </nav>
      </header>

      <section className="py-16 text-center">
        <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
          كل اللي محتاجه عشان تذاكر <span className="text-brand-600">بذكاء</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-slate-600 dark:text-slate-300">
          منصة لطلاب كلية العلوم: شرح، ملخصات، مساعد ذكي، ومنظم وقت. ابدأ من المستوى الأول.
        </p>
        <Link href="/register" className="btn mt-8 px-8 py-3 text-base">ابدأ دلوقتي</Link>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {features.map((f) => (
          <div key={f.t} className="card">
            <h2 className="mb-1 text-lg font-bold">{f.t}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{f.d}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
