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

// بترجع المستخدم وبروفايله، ولو مش مسجل بتحوله للدخول
export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, level, division, role")
    .eq("id", user.id)
    .single();

  return { supabase, user, profile: profile as Profile | null };
}

export async function requireStaff() {
  const ctx = await requireUser();
  if (!ctx.profile || ctx.profile.role === "student") redirect("/dashboard");
  return ctx;
}
