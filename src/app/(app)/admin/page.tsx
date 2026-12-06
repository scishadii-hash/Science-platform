import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";

async function addSubject(formData: FormData) {
  "use server";
  const { supabase } = await requireStaff();
  await supabase.from("subjects").insert({
    name_ar: String(formData.get("name_ar") ?? "").trim(),
    name_en: String(formData.get("name_en") ?? "").trim() || null,
    code: String(formData.get("code") ?? "").trim() || null,
    level: Number(formData.get("level")),
    division: String(formData.get("division") ?? "").trim() || null,
    description: String(formData.get("description") ?? "").trim() || null,
    difficulty: Number(formData.get("difficulty") ?? 3),
  });
  revalidatePath("/admin");
  revalidatePath("/subjects");
}

async function addLecture(formData: FormData) {
  "use server";
  const { supabase } = await requireStaff();
  await supabase.from("lectures").insert({
    subject_id: String(formData.get("subject_id")),
    title: String(formData.get("title") ?? "").trim(),
    position: Number(formData.get("position") ?? 1),
    kind: String(formData.get("kind")) === "practical" ? "practical" : "theory",
    content: String(formData.get("content") ?? ""),
  });
  revalidatePath("/admin");
}

async function addResource(formData: FormData) {
  "use server";
  const { supabase } = await requireStaff();
  const url = String(formData.get("url") ?? "").trim();
  // نقبل روابط http/https بس
  if (!/^https?:\/\//i.test(url)) return;
  const lecture_id = String(formData.get("lecture_id") ?? "");
  await supabase.from("resources").insert({
    subject_id: String(formData.get("subject_id")),
    lecture_id: lecture_id || null,
    title: String(formData.get("title") ?? "").trim(),
    type: String(formData.get("type") ?? "link"),
    url,
  });
  revalidatePath("/admin");
}

// تفعيل أو تمديد أو إلغاء اشتراك طالب (للأدمن بس). days = 0 يلغي الاشتراك.
async function setPremium(formData: FormData) {
  "use server";
  const { supabase, profile } = await requireStaff();
  if (profile?.role !== "admin") redirect("/admin?msg=forbidden");

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const days = Math.min(3650, Math.max(0, Math.floor(Number(formData.get("days") ?? 30)) || 0));
  if (!email) redirect("/admin?msg=notfound");

  const { data: target } = await supabase
    .from("profiles")
    .select("id, premium_until")
    .eq("email", email)
    .maybeSingle();
  if (!target) redirect("/admin?msg=notfound");

  const now = new Date();
  let until = now;
  if (days > 0) {
    const current = target.premium_until ? new Date(target.premium_until) : null;
    const base = current && current > now ? current : now;
    until = new Date(base.getTime() + days * 86400000);
  }

  const { error } = await supabase
    .from("profiles")
    .update({ premium_until: until.toISOString() })
    .eq("id", target.id);

  revalidatePath("/admin");
  redirect(error ? "/admin?msg=error" : "/admin?msg=ok");
}

const MESSAGES: Record<string, string> = {
  ok: "تم تحديث الاشتراك ✅",
  notfound: "مفيش حساب بالإيميل ده. اتأكد إنه سجل في الموقع.",
  forbidden: "التفعيل للأدمن بس.",
  error: "حصلت مشكلة وماتحفظش. جرب تاني.",
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>;
}) {
  const { supabase, profile } = await requireStaff();
  const sp = await searchParams;
  const isAdmin = profile?.role === "admin";
  const flash = sp.msg ? MESSAGES[sp.msg] : null;

  const [{ data: subjects }, { data: lectures }, { count: studentsCount }] = await Promise.all([
    supabase.from("subjects").select("id, name_ar, level").order("level").order("name_ar"),
    supabase.from("lectures").select("id, title, subject_id").order("created_at", { ascending: false }).limit(200),
    supabase.from("profiles").select("*", { count: "exact", head: true }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">لوحة المشرف</h1>
        <p className="text-sm text-slate-500">
          دورك: {profile?.role === "admin" ? "أدمن" : "مشرف محتوى"} · عدد المستخدمين: {studentsCount ?? 0}
        </p>
      </div>

      <section className="card space-y-3">
        <h2 className="font-bold">إضافة مادة</h2>
        <form action={addSubject} className="grid gap-3 sm:grid-cols-2">
          <input name="name_ar" required placeholder="اسم المادة بالعربي" className="input" />
          <input name="name_en" placeholder="الاسم بالإنجليزي" dir="ltr" className="input" />
          <input name="code" placeholder="الكود (CHEM101)" dir="ltr" className="input" />
          <select name="level" className="input" defaultValue="1">
            {[1, 2, 3, 4].map((l) => <option key={l} value={l}>المستوى {l}</option>)}
          </select>
          <input name="division" placeholder="الشعبة (فاضي = لكل الشعب)" className="input" />
          <select name="difficulty" className="input" defaultValue="3">
            {[1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>صعوبة {d}</option>)}
          </select>
          <input name="description" placeholder="وصف قصير" className="input sm:col-span-2" />
          <button className="btn sm:col-span-2">إضافة المادة</button>
        </form>
      </section>

      <section className="card space-y-3">
        <h2 className="font-bold">إضافة محاضرة</h2>
        <form action={addLecture} className="grid gap-3 sm:grid-cols-2">
          <select name="subject_id" required className="input sm:col-span-2">
            <option value="">اختار المادة</option>
            {subjects?.map((s) => (
              <option key={s.id} value={s.id}>م{s.level} - {s.name_ar}</option>
            ))}
          </select>
          <input name="title" required placeholder="عنوان المحاضرة" className="input" />
          <input name="position" type="number" min={1} defaultValue={1} className="input" />
          <select name="kind" className="input sm:col-span-2" defaultValue="theory">
            <option value="theory">نظري</option>
            <option value="practical">عملي</option>
          </select>
          <textarea name="content" rows={8} placeholder="شرح المحاضرة" className="input sm:col-span-2" />
          <button className="btn sm:col-span-2">إضافة المحاضرة</button>
        </form>
      </section>

      {flash && (
        <p className="rounded-xl bg-slate-100 p-3 text-sm dark:bg-slate-800">{flash}</p>
      )}

      {isAdmin && (
        <section className="card space-y-3">
          <h2 className="font-bold">تفعيل اشتراك طالب</h2>
          <form action={setPremium} className="grid gap-3 sm:grid-cols-3">
            <input name="email" type="email" required dir="ltr" placeholder="إيميل الطالب" className="input sm:col-span-2" />
            <input name="days" type="number" min={0} max={3650} defaultValue={30} className="input" />
            <button className="btn sm:col-span-3">تفعيل / تمديد</button>
          </form>
          <p className="text-xs text-slate-500">
            الرقم = عدد الأيام. لو الطالب مشترك بالفعل، الأيام بتتضاف على اشتراكه الحالي. اكتب 0 لإلغاء الاشتراك.
          </p>
        </section>
      )}

      <section className="card space-y-3">
        <h2 className="font-bold">إضافة ملف أو رابط</h2>
        <form action={addResource} className="grid gap-3 sm:grid-cols-2">
          <select name="subject_id" required className="input">
            <option value="">اختار المادة</option>
            {subjects?.map((s) => (
              <option key={s.id} value={s.id}>م{s.level} - {s.name_ar}</option>
            ))}
          </select>
          <select name="lecture_id" className="input">
            <option value="">(اختياري) ربط بمحاضرة</option>
            {lectures?.map((l) => (
              <option key={l.id} value={l.id}>{l.title}</option>
            ))}
          </select>
          <input name="title" required placeholder="العنوان" className="input" />
          <select name="type" className="input" defaultValue="pdf">
            <option value="pdf">PDF</option>
            <option value="video">فيديو</option>
            <option value="link">رابط</option>
            <option value="exam">امتحان سابق</option>
          </select>
          <input name="url" required type="url" dir="ltr" placeholder="https://..." className="input sm:col-span-2" />
          <button className="btn sm:col-span-2">إضافة</button>
        </form>
        <p className="text-xs text-slate-500">
          ارفع الملفات على Google Drive أو Supabase Storage وحط الرابط هنا.
        </p>
      </section>
    </div>
  );
}