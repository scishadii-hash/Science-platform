import Link from "next/link";

const links = [
  { href: "/dashboard", label: "الرئيسية" },
  { href: "/subjects", label: "المواد والمحاضرات" },
  { href: "/planner", label: "منظم الوقت" },
  { href: "/research", label: "الأبحاث والمصادر" },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/dashboard" className="font-bold text-brand-700 dark:text-brand-500">
            منصة العلوم
          </Link>
          <span className="text-xs text-slate-500">دخول مباشر بدون حساب</span>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-2 text-sm">
          {links.map((l) => (
            <Link key={l.href} href={l.href}
              className="whitespace-nowrap rounded-lg px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
              {l.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
