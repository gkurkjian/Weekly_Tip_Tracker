"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { WINDOW_MINUTES, clearFailures, isLockedOut, recordFailure } from "./loginGuard";
import { ROLES, isConfigured, isRole, passwordMatches, sessionToken } from "./session";

const WRONG_PASSWORD_DELAY_MS = 1000; // slows down guessing

// Used with useActionState: login.bind(null, "manager" | "me").
export async function login(role, prevState, formData) {
  if (!isRole(role)) return { error: "Something went wrong. Reload the page." };

  if (!isConfigured(role)) {
    return {
      error: `This password isn't set up yet. Add ${ROLES[role].passwordEnv} and SESSION_SECRET to .env.local, then restart the app.`,
    };
  }

  if (await isLockedOut(role)) {
    return { error: `Too many wrong passwords. Wait ${WINDOW_MINUTES} minutes, then try again.` };
  }

  if (!passwordMatches(role, formData.get("password") ?? "")) {
    await recordFailure(role);
    await new Promise((resolve) => setTimeout(resolve, WRONG_PASSWORD_DELAY_MS));
    return { error: "Wrong password. Try again." };
  }

  await clearFailures(role);

  const cookieStore = await cookies();
  cookieStore.set(ROLES[role].cookie, sessionToken(role), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ROLES[role].maxAge,
  });
  redirect(ROLES[role].home);
}

export async function logout(role) {
  if (!isRole(role)) return;
  const cookieStore = await cookies();
  cookieStore.delete(ROLES[role].cookie);
  redirect(ROLES[role].login);
}
