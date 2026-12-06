import { NextResponse, type NextRequest } from "next/server";

export function middleware(_request: NextRequest) {
  // المنصة متاحة للزوار بدون إنشاء حساب أو تسجيل دخول.
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
