import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  level: number | null;
  division: string | null;
  role: "student" | "moderator" | "admin";
};

// وضع الزائر: لا توجد حسابات. المعرّف ثابت للتوافق المؤقت مع الصفحات القديمة فقط.
const GUEST_ID = "00000000-0000-4000-8000-000000000001";

export async function requireUser() {
  const supabase = await createClient();
  return {
    supabase,
    user: { id: GUEST_ID, email: null },
    profile: null as Profile | null,
  };
}

export async function requireStaff() {
  redirect("/dashboard");
}
