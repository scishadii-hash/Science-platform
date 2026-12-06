"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LectureActions({
  lectureId,
  userId,
  initialFav,
  initialDone,
}: {
  lectureId: string;
  userId: string;
  initialFav: boolean;
  initialDone: boolean;
}) {
  const [fav, setFav] = useState(initialFav);
  const [done, setDone] = useState(initialDone);
  const [busy, setBusy] = useState(false);

  async function toggleFav() {
    setBusy(true);
    const supabase = createClient();
    if (fav) {
      const { error } = await supabase.from("favorites").delete().eq("user_id", userId).eq("lecture_id", lectureId);
      if (!error) setFav(false);
    } else {
      const { error } = await supabase.from("favorites").insert({ user_id: userId, lecture_id: lectureId });
      if (!error) setFav(true);
    }
    setBusy(false);
  }

  async function toggleDone() {
    setBusy(true);
    const supabase = createClient();
    if (done) {
      const { error } = await supabase.from("progress").delete().eq("user_id", userId).eq("lecture_id", lectureId);
      if (!error) setDone(false);
    } else {
      const { error } = await supabase.from("progress").insert({ user_id: userId, lecture_id: lectureId });
      if (!error) setDone(true);
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button onClick={toggleDone} disabled={busy} className={done ? "btn" : "btn-outline"}>
        {done ? "✅ خلصتها" : "علّم إني خلصتها"}
      </button>
      <button onClick={toggleFav} disabled={busy} className="btn-outline">
        {fav ? "★ في المفضلة" : "☆ ضيف للمفضلة"}
      </button>
    </div>
  );
}
