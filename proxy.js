// Runs before every page request (Next.js 16's name for "middleware").
// Sends people without the right password cookie to the matching login page.
//   /me, /me/...   -> needs your password     (login: /me/login)
//   everything else -> needs manager password (login: /login)

import { NextResponse } from "next/server";
import { ROLES, isValidSession } from "./app/lib/session";

function roleForPath(pathname) {
  return pathname === "/me" || pathname.startsWith("/me/") ? "me" : "manager";
}

export function proxy(request) {
  const { pathname } = request.nextUrl;
  const role = roleForPath(pathname);
  const { cookie, home, login } = ROLES[role];
  const loggedIn = isValidSession(role, request.cookies.get(cookie)?.value);

  if (pathname === login) {
    // Already logged in? Skip the password screen.
    return loggedIn ? NextResponse.redirect(new URL(home, request.url)) : NextResponse.next();
  }

  if (!loggedIn) {
    return NextResponse.redirect(new URL(login, request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Skip Next.js build files and images/icons from /public.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
