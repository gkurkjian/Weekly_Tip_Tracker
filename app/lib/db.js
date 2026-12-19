// The Neon database connection. SERVER ONLY: reads DATABASE_URL, so never
// import this from a "use client" file. Tables are in db/schema.sql.

import { neon } from "@neondatabase/serverless";

let sql = null;

export function isDbConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

export function db() {
  if (!isDbConfigured()) throw new Error("DATABASE_URL is not set");
  sql ??= neon(process.env.DATABASE_URL);
  return sql;
}
