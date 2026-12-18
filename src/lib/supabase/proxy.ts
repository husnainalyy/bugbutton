import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/messages";
import { readSupabasePublicEnv } from "@/lib/env";
import { fetchWithLimit } from "@/lib/supabase/fetch";

const AUTH_ENTRY = new Set(["/login", "/signup"]);

export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const protectedPath = path === "/dashboard" || path.startsWith("/dashboard/");
  const env = readSupabasePublicEnv();

  if (!env) {
    if (protectedPath) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("error", "config");
      return NextResponse.redirect(url);
    }
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.key, {
    global: { fetch: fetchWithLimit },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([key, value]) => {
          supabaseResponse.headers.set(key, value);
        });
      },
    },
  });

  // getClaims verifies the JWT. getSession only reads the cookie.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  if (!signedIn && protectedPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", path + request.nextUrl.search);
    return redirectWithSession(supabaseResponse, url);
  }

  if (signedIn && AUTH_ENTRY.has(path)) {
    const next = safeNextPath(request.nextUrl.searchParams.get("next"));
    return redirectWithSession(supabaseResponse, new URL(next, request.url));
  }

  return supabaseResponse;
}

function redirectWithSession(sessionResponse: NextResponse, url: URL) {
  const redirect = NextResponse.redirect(url);
  sessionResponse.cookies.getAll().forEach((cookie) => {
    redirect.cookies.set(cookie);
  });
  for (const name of ["cache-control", "expires", "pragma"]) {
    const value = sessionResponse.headers.get(name);
    if (value) redirect.headers.set(name, value);
  }
  return redirect;
}
