import { NextResponse } from "next/server";
import { aiErrorMessage, generate } from "@/lib/ai";

export const maxDuration = 60;

const SYSTEM = `انت مساعد بحث علمي لطلاب كلية العلوم. اكتب بالعربي المبسط مع المصطلحات العلمية بالإنجليزي.
الرد لازم يكون بالشكل ده:
## ملخص الموضوع
(فقرتين أو تلاتة واضحين)
## النقاط الأساسية
(نقاط مرتبة)
## مصطلحات مهمة
(المصطلح بالإنجليزي: شرحه)
## كلمات بحث مقترحة
(5 إلى 8 عبارات إنجليزي ينفع تتكتب في Google Scholar أو PubMed أو غيرهم)
## فين تدور
(أسماء قواعد بيانات ومواقع علمية معروفة تناسب الموضوع، من غير روابط محددة)
مهم: ماتألفش أبحاث أو أسماء باحثين أو روابط أو أرقام. لو معلومة مش مؤكدة قول كده. وفي الآخر ذكّر الطالب إن الملخص ده نقطة بداية ولازم يراجع المصادر الأصلية.`;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const topic = String(body.topic ?? "").trim();
  if (!topic) return NextResponse.json({ error: "اكتب الموضوع." }, { status: 400 });
  if (topic.length > 300) return NextResponse.json({ error: "الموضوع طويل، اختصره." }, { status: 400 });

  try {
    const summary = await generate({
      system: SYSTEM,
      messages: [{ role: "user", parts: [{ text: `الموضوع: ${topic}` }] }],
    });
    if (!summary) return NextResponse.json({ error: "معرفناش نجهز ملخص للموضوع ده، جرب صياغة تانية." }, { status: 502 });
    return NextResponse.json({ summary });
  } catch (err) {
    return NextResponse.json({ error: aiErrorMessage(err) }, { status: 502 });
  }
}
