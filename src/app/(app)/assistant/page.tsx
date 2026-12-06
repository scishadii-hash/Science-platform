import { requireUser } from "@/lib/auth";
import { getPlan } from "@/lib/ai";
import Assistant from "./Assistant";

export default async function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const { supabase, user, profile } = await requireUser();
  const sp = await searchParams;

  const [{ data: subjects }, { data: history }, plan] = await Promise.all([
    supabase.from("subjects").select("id, name_ar, level").order("level").order("name_ar"),
    supabase
      .from("chat_messages")
      .select("role, content")
      .order("created_at", { ascending: false })
      .limit(20),
    getPlan(supabase, user.id),
  ]);

  return (
    <Assistant
      subjects={subjects ?? []}
      defaultSubject={sp.subject ?? ""}
      initialMessages={(history ?? []).reverse() as { role: "user" | "assistant"; content: string }[]}
      dailyLimit={plan.limit}
      userLevel={profile?.level ?? 1}
    />
  );
}
