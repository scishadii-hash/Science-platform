"use client";

import { useEffect, useState } from "react";

export default function LectureActions({
  lectureId,
  initialFav,
  initialDone,
}: {
  lectureId: string;
  initialFav: boolean;
  initialDone: boolean;
}) {
  const [fav, setFav] = useState(initialFav);
  const [done, setDone] = useState(initialDone);

  useEffect(() => {
    setFav(localStorage.getItem(`science:fav:${lectureId}`) === "1");
    setDone(localStorage.getItem(`science:done:${lectureId}`) === "1");
  }, [lectureId]);

  function toggleFav() {
    const next = !fav;
    setFav(next);
    localStorage.setItem(`science:fav:${lectureId}`, next ? "1" : "0");
  }

  function toggleDone() {
    const next = !done;
    setDone(next);
    localStorage.setItem(`science:done:${lectureId}`, next ? "1" : "0");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button onClick={toggleDone} className={done ? "btn" : "btn-outline"}>
        {done ? "✅ خلصتها" : "علّم إني خلصتها"}
      </button>
      <button onClick={toggleFav} className="btn-outline">
        {fav ? "★ في المفضلة" : "☆ ضيف للمفضلة"}
      </button>
      <span className="self-center text-xs text-slate-500">الحفظ على الجهاز ده فقط</span>
    </div>
  );
}
