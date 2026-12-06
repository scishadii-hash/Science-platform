import Link from "next/link";
import { requireUser } from "@/lib/auth";

const links = [
  { href: "/dashboard", label: "الرئيسية" },
  { href: "/subjects", label: "المواد" },
  { href: "/assistant", label: "المساعد الذكي" },
  { href: "/planner", label: "المنظم" },
  { href: "/research", label: "الأبحاث" },
  { href: "/support", label: "الاشتراك والدعم" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireUser();
  const isStaff = profile && profile.role !== "student";

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/dashboard" className="font-bold text-brand-700 dark:text-brand-500">
            منصة العلوم
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/profile" className="text-sm hover:underline">
              {profile?.full_name ?? "حسابي"}
            </Link>
            {isStaff && (
              <Link href="/admin" className="rounded-lg bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800">
                لوحة المشرف
              </Link>
            )}
            <form action="/auth/signout" method="post">
              <button className="btn-outline px-3 py-1 text-xs">خروج</button>
            </form>
          </div>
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
