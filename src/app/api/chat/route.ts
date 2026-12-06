import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  BASE_SYSTEM,
  aiErrorMessage,
  consumeQuota,
  generate,
  limitMessage,
  toGemini,
} from "@/lib/ai";

export const maxDuration = 60;

const MODE_HINT: Record<string, string> = {
  explain: "الطالب عايز شرح. اشرح النقطة خطوة خطوة بمثال.",
  quiz: "الطالب عايز أسئلة تدريب. اكتب 5 أسئلة (مزيج اختيار من متعدد وسؤال مقالي قصير) من المحتوى، وبعد كل الأسئلة اكتب الإجابات النموذجية مع شرح مختصر لكل إجابة.",
  chat: "",
};

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "لازم تسجل دخول." }, { status: 401 });

  let body: { message?: string; subjectId?: string | null; mode?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح." }, { status: 400 });
  }

  const message = (body.message ?? "").trim();
  if (!message) return NextResponse.json({ error: "اكتب سؤالك الأول." }, { status: 400 });
  if (message.length > 4000) {
    return NextResponse.json({ error: "الرسالة طويلة قوي (أقصى حد 4000 حرف)." }, { status: 400 });
  }
  const mode = body.mode && body.mode in MODE_HINT ? body.mode : "chat";
  const subjectId = body.subjectId || null;

  const quota = await consumeQuota(supabase, user.id).catch(() => null);
  if (!quota) return NextResponse.json({ error: "حصلت مشكلة، جرب كمان شوية." }, { status: 500 });
  if (!quota.ok) {
    return NextResponse.json(
      { error: limitMessage(quota.premium), limitReached: true },
      { status: 429 }
    );
  }

  // محتوى المادة (لو الطالب اختار مادة). RLS هي اللي بتحمي القراءة.
  let context = "";
  if (subjectId) {
    const { data: lectures } = await supabase
      .from("lectures")
      .select("title, content")
      .eq("subject_id", subjectId)
      .order("position")
      .limit(30);
    let used = 0;
    for (const l of lectures ?? []) {
      if (!l.content) continue;
      const chunk = `### ${l.title}\n${l.content}\n\n`;
      if (used + chunk.length > 14000) break;
      context += chunk;
      used += chunk.length;
    }
  }

  // آخر رسايل للمحادثة
  const { data: history } = await supabase
    .from("chat_messages")
    .select("role, content")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(8);
  const past = toGemini(
    (history ?? []).reverse().map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content as string,
    }))
  );

  const system =
    BASE_SYSTEM +
    (MODE_HINT[mode] ? `\n\n${MODE_HINT[mode]}` : "") +
    (context ? `\n\nمحتوى المنصة للمادة:\n${context}` : "");

  try {
    const reply =
      (await generate({
        system,
        messages: [...past, { role: "user", parts: [{ text: message }] }],
      })) || "معرفتش أرد على السؤال ده، جرب تصيغه بشكل تاني.";

    await supabase.from("chat_messages").insert([
      { user_id: user.id, role: "user", content: message, subject_id: subjectId },
      { user_id: user.id, role: "assistant", content: reply, subject_id: subjectId },
    ]);

    return NextResponse.json({ reply, remaining: quota.remaining });
  } catch (err) {
    return NextResponse.json({ error: aiErrorMessage(err) }, { status: 502 });
  }
}
