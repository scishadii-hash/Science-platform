import { requireUser } from "@/lib/auth";
import Research from "./Research";

export default async function ResearchPage() {
  const { supabase } = await requireUser();
  const { data: notes } = await supabase
    .from("research_notes")
    .select("id, topic, summary, created_at")
    .order("created_at", { ascending: false })
    .limit(20);

  return <Research initialNotes={notes ?? []} />;
}
