# منصة كلية العلوم

منصة ويب لطلاب كلية العلوم: حسابات حقيقية، محاضرات ومواد، مساعد ذكي (Gemini)، منظم وقت، أبحاث، واشتراك بحدود استخدام.

**التقنيات:** Next.js 15 + TypeScript + Tailwind، وSupabase (Auth + PostgreSQL + RLS)، وGemini API.

## لو عندك نسخة قديمة (اللي كانت بـ Claude)

اللي هتعمله بالترتيب:

1. فك الـ zip الجديد وانسخ الملفات فوق الملفات القديمة في مشروعك (اسمح بالاستبدال).
2. في Supabase افتح **SQL Editor** وشغل ملف `supabase/migration-premium.sql` (بيضيف الاشتراك. تشغيله مرتين مفيهوش مشكلة).
3. اعمل مفتاح جيميناي مجاني من https://aistudio.google.com (زرار Get API key).
4. في `.env.local` شيل `ANTHROPIC_API_KEY` وضيف القيم الجديدة (شوف `.env.example`): `GEMINI_API_KEY` و`GEMINI_MODEL` و`FREE_DAILY_LIMIT` و`PREMIUM_DAILY_LIMIT` و`NEXT_PUBLIC_PREMIUM_PRICE` و`NEXT_PUBLIC_PAYMENT_INFO`.
5. شغل `npm install` (الحزمة بتاعة Anthropic اتشالت) وبعدين `npm run dev` وجرب محلياً.
6. ارفع على GitHub، وفي Vercel غيّر الـ Environment Variables بنفس القيم وسوّي Redeploy.

## التشغيل من الصفر

### 1) تثبيت الحزم
محتاج Node.js 20 أو أحدث.

```bash
npm install
```

### 2) إعداد Supabase
1. اعمل حساب على supabase.com وأنشئ Project جديد.
2. افتح **SQL Editor**، والصق محتوى الملف `supabase/schema.sql` كله، واضغط **Run**. (مش محتاج `migration-premium.sql` هنا.)
3. من **Project Settings > API** انسخ `Project URL` و`anon public key`.
4. من **Authentication > URL Configuration**:
   - Site URL: `http://localhost:3000` (وبعد النشر حط رابط موقعك).
   - Redirect URLs: ضيف `http://localhost:3000/auth/callback` ورابط موقعك بعد النشر + `/auth/callback`.
5. (اختياري) الدخول بجوجل: **Authentication > Providers > Google**، وفعّله بـ Client ID وSecret من Google Cloud Console.

### 3) متغيرات البيئة
```bash
cp .env.example .env.local
```
افتح `.env.local` واملاه. مفتاح `GEMINI_API_KEY` بيتقرأ في السيرفر بس ومبيظهرش للمتصفح. **ماترفعش `.env.local` على GitHub.**

### 4) تشغيل محلي
```bash
npm run dev
```
افتح http://localhost:3000

### 5) خليك انت أدمن
سجل حسابك في الموقع الأول، وبعدين شغل في SQL Editor (غير الإيميل):

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'your@email.com');
```
هتظهرلك "لوحة المشرف" لإضافة المواد والمحاضرات والملفات وتفعيل الاشتراكات.

## النشر على Vercel
1. ارفع المشروع على GitHub (من غير `.env.local`).
2. في vercel.com اعمل Import للمشروع.
3. ضيف نفس متغيرات `.env.local` في **Environment Variables** (وخلي `NEXT_PUBLIC_SITE_URL` رابط موقعك).
4. Deploy، وبعدها حدّث Site URL وRedirect URLs في Supabase برابط الموقع الجديد.

## الاشتراك والحدود (فريميوم)
- كل طالب ليه حد يومي للمساعد الذكي: `FREE_DAILY_LIMIT` للمجاني و`PREMIUM_DAILY_LIMIT` للمشترك. كل رسالة أو تلخيص ملف أو بحث بيتحسب 1.
- لما الطالب يعدي الحد، بتظهرله رسالة تقوله يفتح صفحة "الاشتراك والدعم".
- الصفحة دي بتعرض السعر وطريقة الدفع اللي انت كاتبها في `NEXT_PUBLIC_PREMIUM_PRICE` و`NEXT_PUBLIC_PAYMENT_INFO` (مثلاً رقم إنستا باي أو فودافون كاش ورقم واتساب).
- لما طالب يحوّلك الفلوس: ادخل **لوحة المشرف > تفعيل اشتراك طالب**، اكتب إيميله وعدد الأيام (مثلاً 30) واضغط تفعيل. لو مشترك بالفعل الأيام بتتضاف على اشتراكه. اكتب 0 لإلغاء الاشتراك.
- التفعيل للأدمن بس، والطالب مينفعش يفعّل لنفسه (متأمن في قاعدة البيانات).
- لاحقاً تقدر تربط بوابة دفع أوتوماتيك بدل التفعيل اليدوي.

## هيكل المشروع
```
supabase/schema.sql              الجداول والصلاحيات (RLS) وبيانات تجريبية (للتشغيل من الصفر)
supabase/migration-premium.sql   إضافة الاشتراك لقاعدة بيانات قديمة
src/middleware.ts                حماية الصفحات وتجديد الجلسة
src/lib/supabase/                اتصال Supabase (متصفح / سيرفر / middleware)
src/lib/ai.ts                    الاتصال بـ Gemini وحدود الاستخدام والاشتراك
src/app/login, register,
  forgot-password,
  reset-password                 الحسابات
src/app/auth/                    callback (تأكيد الإيميل وجوجل) وsignout
src/app/(app)/                   الصفحات المحمية: dashboard, subjects, lectures,
                                 assistant, planner, research, support, profile, admin
src/app/api/                     chat, summarize (PDF), research
```

## ملاحظات مهمة
- **الأمان:** كل بيانات الطالب الخاصة (تقدمه، مفضلته، محادثاته، امتحاناته) محمية بـ Row Level Security، والطالب مينفعش يغير دوره ولا اشتراكه بنفسه.
- **اسم موديل جيميناي بيتغير:** لو ظهر خطأ إن الموديل مش موجود، غيّر `GEMINI_MODEL` في `.env.local` (وفي Vercel) لاسم موجود في AI Studio، من غير ما تلمس الكود.
- **الخطة المجانية لجيميناي ليها حدود:** لو طلاب كتير استخدموا المساعد في نفس الوقت ممكن يظهر "الخدمة مزدحمة". وكمان على الخطة المجانية جوجل ممكن تستخدم المحادثات في تحسين منتجاتها، فاقرأ شروط الخطة قبل ما تفتح المنصة للطلاب. لو كبرت، هتحتاج تفعّل الدفع في حساب جوجل بتاعك.
- **المحتوى:** المساعد بيعتمد على نص المحاضرات اللي المشرف بيضيفه لما الطالب يختار مادة. كل ما زاد المحتوى، زادت دقة الردود.
- **الأبحاث:** القسم بيدي ملخص وكلمات بحث وأسماء قواعد بيانات معروفة، من غير روابط مختلقة. الطالب لازم يراجع المصادر الأصلية.
- **الملفات:** ارفع الـ PDF على Google Drive أو Supabase Storage وحط الرابط من لوحة المشرف.

## لسه مش متضاف (مراحل جاية)
منتدى الأسئلة والأجوبة، مجموعات المذاكرة، بنك الأسئلة، تثبيت كتطبيق (PWA)، بيع الملازم، ورفع الملفات مباشرة من لوحة المشرف، ودفع أوتوماتيك.
