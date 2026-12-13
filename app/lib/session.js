// Simple password sessions. SERVER ONLY (uses node:crypto) — never import
// this from a "use client" file.
//
// Two roles, each with its own password from .env.local:
//   manager -> MANAGER_PASSWORD, opens the tip entry screen (/)
//   me      -> MY_PASSWORD,      opens your stats (/me)
// After a correct password the browser gets an httpOnly cookie holding a
// signature of (role + password). Changing a password in .env.local
// therefore logs that role out everywhere.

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

export function sessionToken(role) {
  return createHmac("sha256", secret()).update(`${role}:${passwordFor(role)}`).digest("hex");
}

export function isValidSession(role, cookieValue) {
  return Boolean(cookieValue) && isConfigured(role) && safeEqual(cookieValue, sessionToken(role));
}
