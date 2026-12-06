import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { BASE_SYSTEM, aiErrorMessage, consumeQuota, generate, limitMessage } from "@/lib/ai";

export const maxDuration = 60;

// جيميناي بيقبل الملف جوه الطلب لحد حوالي 20 ميجا، بس بنحدد 10 عشان الأمان والسرعة
const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "لازم تسجل دخول." }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "ارفع ملف PDF." }, { status: 400 });
  }
  if (file.type !== "application/pdf") {
    return NextResponse.json({ error: "الملف لازم يكون PDF." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "الملف كبير، أقصى حجم 10 ميجا." }, { status: 400 });
  }

  const quota = await consumeQuota(supabase, user.id).catch(() => null);
  if (!quota) return NextResponse.json({ error: "حصلت مشكلة، جرب كمان شوية." }, { status: 500 });
  if (!quota.ok) {
    return NextResponse.json({ error: limitMessage(quota.premium), limitReached: true }, { status: 429 });
  }

  const data = Buffer.from(await file.arrayBuffer()).toString("base64");

  try {
    const summary = await generate({
      system: BASE_SYSTEM,
      messages: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: "application/pdf", data } },
            {
              text: "لخصلي الملف ده للمذاكرة: أهم النقاط في شكل نقاط مرتبة، التعريفات والقوانين المهمة، وأهم 5 أسئلة ممكن تيجي في الامتحان.",
            },
          ],
        },
      ],
    });
    return NextResponse.json({
      summary: summary || "معرفناش نطلع ملخص من الملف ده.",
      remaining: quota.remaining,
    });
  } catch (err) {
    return NextResponse.json({ error: aiErrorMessage(err) }, { status: 502 });
  }
}
