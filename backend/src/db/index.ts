import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { CREATE_TABLES } from "./schema";

const DB_PATH = process.env.DB_PATH || path.join(__dirname, "../../data/tfm4.db");

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;

  try {
    const dbDir = path.dirname(DB_PATH);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    _db = new Database(DB_PATH);
    _db.pragma("journal_mode = WAL");
    _db.pragma("foreign_keys = ON");
    _db.exec(CREATE_TABLES);
  } catch (err) {
    console.error("Failed to initialize database:", err);
    process.exit(1);
  }

  return _db;
}
