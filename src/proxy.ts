import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { isLocale, LOCALE_COOKIE, negotiate } from "@/i18n/config";
import { sectionFor } from "@/lib/sections";

/** Routes that require a signed-in user. */
const PROTECTED = ["/dashboard", "/universe", "/profile", "/settings", "/onboarding"];
const AUTH_PAGES = ["/login", "/register"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  // Section accent + interface language for the first server render (no colour/language flash).
  const forward = new Headers(request.headers);
  forward.set("x-mood-section", sectionFor(pathname));
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : negotiate(request.headers.get("accept-language"));
  forward.set("x-mood-locale", locale);
  const next = () => NextResponse.next({ request: { headers: forward } });
  const finish = (res: NextResponse) => {
    // First visit: remember the detected language (visitors keep it locally; accounts sync it).
    if (!isLocale(saved)) res.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return res;
  };

  if (!isSupabaseConfigured) {
    if (isProtected) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", pathname);
      return finish(NextResponse.redirect(url));
    }
    return finish(next());
  }

  let response = next();
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        forward.set("cookie", request.cookies.toString());
        response = next();
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Refreshes the session cookie when needed.
  const { data } = await supabase.auth.getUser();
  const user = data.user;

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    return finish(NextResponse.redirect(url));
  }
  if (user && AUTH_PAGES.includes(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return finish(NextResponse.redirect(url));
  }
  return finish(response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
