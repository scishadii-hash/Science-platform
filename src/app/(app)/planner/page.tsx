import { requireUser } from "@/lib/auth";
import Planner from "./Planner";

export default async function PlannerPage() {
  const { supabase, user } = await requireUser();

  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const [{ data: exams }, { data: sessions }] = await Promise.all([
    supabase
      .from("exams")
      .select("id, subject_name, exam_date, difficulty, lectures_count")
      .eq("user_id", user.id)
      .order("exam_date"),
    supabase
      .from("study_sessions")
      .select("minutes, created_at")
      .eq("user_id", user.id)
      .gte("created_at", since),
  ]);

  return <Planner userId={user.id} initialExams={exams ?? []} initialSessions={sessions ?? []} />;
}
