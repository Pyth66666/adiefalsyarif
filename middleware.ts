import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabaseEnv, isSupabaseConfigured } from "@/lib/supabase/env";

const STATIC_HOSTS: Record<string, string> = {
  "tools.adiefalsyarif.my": "/tools",
  "vibe.adiefalsyarif.my": "/vibe",
  "jalan.adiefalsyarif.my": "/jalan",
  "logs.adiefalsyarif.my": "/logs",
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Subdomains that serve a static site from a public/ folder:
  // tools = Utility Hub, vibe = HackDev Build Quest, jalan = Laluan KL route planner,
  // logs = Logs Checker browser edition (scans run in the visitor's browser; nothing is uploaded).
  const host = (request.headers.get("host") ?? "").split(":")[0].toLowerCase();
  const staticDir = STATIC_HOSTS[host];
  if (staticDir) {
    const siteUrl = request.nextUrl.clone();
    siteUrl.pathname = pathname === "/" ? `${staticDir}/index.html` : `${staticDir}${pathname}`;
    return NextResponse.rewrite(siteUrl);
  }

  // Only /admin needs the auth check; every other page skips it.
  if (!pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const { url, anonKey } = supabaseEnv();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Stamp pathname so admin layout can exempt login
  response.headers.set("x-pathname", pathname);

  const isAdminPath = pathname.startsWith("/admin");
  const isLogin = pathname === "/admin/login";

  if (isAdminPath && !isLogin && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isLogin && user) {
    const adminUrl = request.nextUrl.clone();
    adminUrl.pathname = "/admin";
    adminUrl.search = "";
    return NextResponse.redirect(adminUrl);
  }

  return response;
}

export const config = {
  // Every request except Next's own static assets, so the subdomain hosts can be seen.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};