import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";

async function saveProfile(formData: FormData) {
  "use server";
  const { supabase, user } = await requireUser();

  const full_name = String(formData.get("full_name") ?? "").trim().slice(0, 100);
  const level = Number(formData.get("level"));
  const division = String(formData.get("division") ?? "").trim().slice(0, 60);

  await supabase
    .from("profiles")
    .update({
      full_name: full_name || null,
      level: level >= 1 && level <= 4 ? level : 1,
      division: division || null,
    })
    .eq("id", user.id);

  revalidatePath("/", "layout");
}

export default async function ProfilePage() {
  const { user, profile } = await requireUser();

  return (
    <div className="mx-auto max-w-md space-y-5">
      <h1 className="text-2xl font-bold">حسابي</h1>

      <form action={saveProfile} className="card space-y-4">
        <div>
          <label className="label">الإيميل</label>
          <input className="input" dir="ltr" value={user.email ?? ""} disabled readOnly />
        </div>
        <div>
          <label className="label" htmlFor="full_name">الاسم</label>
          <input id="full_name" name="full_name" className="input" defaultValue={profile?.full_name ?? ""} required />
        </div>
        <div>
          <label className="label" htmlFor="level">المستوى</label>
          <select id="level" name="level" className="input" defaultValue={profile?.level ?? 1}>
            {[1, 2, 3, 4].map((l) => (
              <option key={l} value={l}>المستوى {l}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="division">الشعبة</label>
          <input id="division" name="division" className="input" defaultValue={profile?.division ?? ""}
            placeholder="مثال: رياضيات، كيمياء، بيولوجي..." />
          <p className="mt-1 text-xs text-slate-500">لو كتبت شعبة، هتشوف مواد شعبتك + المواد المشتركة.</p>
        </div>
        <button className="btn w-full">حفظ</button>
      </form>
    </div>
  );
}
