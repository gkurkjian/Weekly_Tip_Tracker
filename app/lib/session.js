// Simple password sessions. SERVER ONLY (uses node:crypto) — never import
// this from a "use client" file.
//
// Two roles, each with its own password from .env.local:
//   manager -> MANAGER_PASSWORD, opens the tip entry screen (/)
//   me      -> MY_PASSWORD,      opens your stats (/me)
// After a correct password the browser gets an httpOnly cookie holding
// "<login time>.<signature of role + password + login time>". The server
// refuses it once it is older than the role's maxAge (so /me really locks
// after 30 minutes, even if someone copied the cookie), and changing a
// password or SESSION_SECRET logs that role out everywhere.

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ROLES = {
  manager: {
    cookie: "wt_manager",
    passwordEnv: "MANAGER_PASSWORD",
    home: "/",
    login: "/login",
    maxAge: 60 * 60 * 24 * 365, // 1 year: type it once on the manager's PC
  },
  me: {
    cookie: "wt_me",
    passwordEnv: "MY_PASSWORD",
    home: "/me",
    login: "/me/login",
    maxAge: 60 * 30, // 30 minutes: it's a shared PC, so your stats lock again soon
  },
};

export function isRole(role) {
  return Object.hasOwn(ROLES, role);
}

function secret() {
  return process.env.SESSION_SECRET ?? "";
}

function passwordFor(role) {
  return process.env[ROLES[role].passwordEnv] ?? "";
}

export function isConfigured(role) {
  return isRole(role) && passwordFor(role).length > 0 && secret().length >= 32;
}

function sha256(text) {
  return createHash("sha256").update(text).digest();
}

// Compare without leaking how many characters matched.
function safeEqual(a, b) {
  return timingSafeEqual(sha256(a), sha256(b));
}

export function passwordMatches(role, input) {
  return isConfigured(role) && safeEqual(String(input), passwordFor(role));
}

const CLOCK_SLACK_MS = 60 * 1000;

export function sessionToken(role, issuedAt = Date.now()) {
  const signature = createHmac("sha256", secret())
    .update(`${role}:${passwordFor(role)}:${issuedAt}`)
    .digest("hex");
  return `${issuedAt}.${signature}`;
}

export function isValidSession(role, cookieValue) {
  if (!cookieValue || !isConfigured(role)) return false;
  const parts = String(cookieValue).split(".");
  const issuedAt = Number(parts[0]);
  if (parts.length !== 2 || !Number.isSafeInteger(issuedAt)) return false;

  const age = Date.now() - issuedAt;
  if (age < -CLOCK_SLACK_MS || age > ROLES[role].maxAge * 1000) return false;
  return safeEqual(String(cookieValue), sessionToken(role, issuedAt));
}
