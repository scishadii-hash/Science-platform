import type { SupabaseClient } from "@supabase/supabase-js";

// اسم الموديل بيتغير مع الوقت. لو ظهر خطأ "model not found" غيره من .env.local
// من غير ما تلمس الكود (شوف الأسماء المتاحة في Google AI Studio).
export const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
export const FREE_LIMIT = Number(process.env.FREE_DAILY_LIMIT || 10);
export const PREMIUM_LIMIT = Number(process.env.PREMIUM_DAILY_LIMIT || 100);

export class AiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export type Part = { text: string } | { inlineData: { mimeType: string; data: string } };
export type GeminiMsg = { role: "user" | "model"; parts: Part[] };

// بيحول سجل المحادثة لشكل جيميناي. جيميناي لازم أول رسالة تكون من المستخدم.
export function toGemini(history: { role: "user" | "assistant"; content: string }[]): GeminiMsg[] {
  const msgs: GeminiMsg[] = history.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
  while (msgs.length && msgs[0].role === "model") msgs.shift();
  return msgs;
}

// بنكلم Gemini API مباشرة بـ fetch، من السيرفر بس. المفتاح مبيوصلش للمتصفح.
export async function generate({
  system,
  messages,
  maxTokens = 4096,
}: {
  system: string;
  messages: GeminiMsg[];
  maxTokens?: number;
}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AiError(500, "GEMINI_API_KEY is not set");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages,
        // الموديلات اللي بتفكر بتخصم من الحد ده كمان، فسايبينه واسع
        generationConfig: { maxOutputTokens: maxTokens },
      }),
      signal: AbortSignal.timeout(55_000),
    }
  );

  if (!res.ok) throw new AiError(res.status, `gemini ${res.status}`);

  const data = await res.json();
  const parts: { text?: string }[] = data?.candidates?.[0]?.content?.parts ?? [];
  return parts.map((p) => p.text ?? "").join("").trim();
}

// هل الطالب مشترك دلوقتي؟ وإيه حده اليومي؟
export async function getPlan(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase.from("profiles").select("premium_until").eq("id", userId).single();
  const until = data?.premium_until ? new Date(data.premium_until) : null;
  const premium = !!until && until.getTime() > Date.now();
  return { premium, until, limit: premium ? PREMIUM_LIMIT : FREE_LIMIT };
}

// بيزود عداد اليوم (جوه الداتابيز) ويرجع هل لسه في رصيد
export async function consumeQuota(supabase: SupabaseClient, userId: string) {
  const plan = await getPlan(supabase, userId);
  const { data, error } = await supabase.rpc("bump_ai_usage");
  if (error) throw new Error("usage check failed");
  const used = Number(data);
  return {
    ok: used <= plan.limit,
    remaining: Math.max(0, plan.limit - used),
    premium: plan.premium,
  };
}

export function limitMessage(premium: boolean) {
  return premium
    ? "خلصت رسايلك النهارده. ارجع بكرة."
    : "خلصت رسايلك المجانية النهارده. افتح صفحة \"الاشتراك والدعم\" من القائمة عشان تكمل، أو ارجع بكرة.";
}

export function aiErrorMessage(err: unknown) {
  if (err instanceof AiError && err.status === 429) {
    return "الخدمة مزدحمة دلوقتي، جرب كمان دقيقة.";
  }
  return "المساعد مش متاح دلوقتي، جرب تاني.";
}

export const BASE_SYSTEM = `انت مساعد دراسي لطلاب كلية العلوم في مصر.
- اتكلم بالعامية المصرية البسيطة والواضحة، واحتفظ بالمصطلحات العلمية بالإنجليزي بين قوسين.
- اشرح بالتدريج: فكرة بسيطة الأول، بعدين التفاصيل، وادي مثال.
- لو مش متأكد من حاجة قول كده بصراحة، وماتألفش معلومات أو مصادر أو أرقام.
- لو السؤال مالوش علاقة بالدراسة، رد باختصار ورجّع الطالب للمذاكرة بلطف.
- لو مرفق "محتوى المنصة"، اعتمد عليه الأول واذكر اسم المحاضرة اللي أخدت منها.`;
