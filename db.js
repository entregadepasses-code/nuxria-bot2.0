import { readFileSync, writeFileSync, existsSync } from "fs";

// Simple JSON-based KV store — no native modules needed
const DB_FILE = "nuxria-db.json";

class SimpleDB {
  constructor() {
    this._data = {};
    this._load();
  }

  _load() {
    if (existsSync(DB_FILE)) {
      try {
        this._data = JSON.parse(readFileSync(DB_FILE, "utf8"));
      } catch {
        this._data = {};
      }
    }
  }

  _save() {
    try {
      writeFileSync(DB_FILE, JSON.stringify(this._data, null, 2));
    } catch (err) {
      console.error("DB save error:", err);
    }
  }

  async get(key) {
    return this._data[key] ?? null;
  }

  async set(key, value) {
    this._data[key] = value;
    this._save();
    return value;
  }

  async add(key, amount) {
    const current = typeof this._data[key] === "number" ? this._data[key] : 0;
    this._data[key] = current + amount;
    this._save();
    return this._data[key];
  }

  async all() {
    return Object.entries(this._data).map(([id, value]) => ({ id, value }));
  }

  async delete(key) {
    delete this._data[key];
    this._save();
  }

  async has(key) {
    return Object.prototype.hasOwnProperty.call(this._data, key);
  }
}

export default new SimpleDB();
