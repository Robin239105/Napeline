import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";
import * as schema from "./schema";

export const DATA_DIR = path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR ?? "data");

function open() {
  mkdirSync(DATA_DIR, { recursive: true });
  const sqlite = new Database(path.join(DATA_DIR, "salon.db"), { timeout: 5000 });
  // Default rollback journal, not WAL: one connection serves the whole app, and all data stays in one file.
  sqlite.pragma("foreign_keys = ON");
  return drizzle(sqlite, { schema });
}

// Survive dev-server module reloads without leaking connections.
const globalDb = globalThis as unknown as { __salonDb?: ReturnType<typeof open> };
export const db = (globalDb.__salonDb ??= open());

export type Db = typeof db;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
