import * as fs from 'fs';
import * as path from 'path';

/**
 * JsonStore<T>
 *
 * A tiny generic persistence primitive used instead of a database.
 * It keeps a Map in memory (fast reads/writes during the process lifetime)
 * and mirrors it to a single JSON file on disk (survives restarts).
 *
 * This is intentionally simple: the product spec explicitly forbids a
 * database, Redis, etc. For a study tool with a handful of documents per
 * user this is more than sufficient, and the interface (get/set/list/delete)
 * is narrow enough that swapping in a real database later only requires
 * changing this one class.
 */
export class JsonStore<T> {
  private cache = new Map<string, T>();
  private readonly filePath: string;
  private loaded = false;

  constructor(fileName: string, baseDir = path.join(process.cwd(), 'data', 'store')) {
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
    }
    this.filePath = path.join(baseDir, fileName);
    this.load();
  }

  private load() {
    if (this.loaded) return;
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = raw.trim() ? JSON.parse(raw) : {};
        Object.entries(parsed).forEach(([k, v]) => this.cache.set(k, v as T));
      }
    } catch (err) {
      // Corrupt store file should never crash the app on boot - start fresh.
      // eslint-disable-next-line no-console
      console.error(`[JsonStore] Failed to load ${this.filePath}:`, err);
    }
    this.loaded = true;
  }

  private persist() {
    const obj: Record<string, T> = {};
    this.cache.forEach((v, k) => (obj[k] = v));
    fs.writeFileSync(this.filePath, JSON.stringify(obj, null, 2), 'utf-8');
  }

  get(id: string): T | undefined {
    return this.cache.get(id);
  }

  getAll(): T[] {
    return Array.from(this.cache.values());
  }

  set(id: string, value: T): T {
    this.cache.set(id, value);
    this.persist();
    return value;
  }

  update(id: string, patch: Partial<T>): T | undefined {
    const existing = this.cache.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...patch };
    this.cache.set(id, updated);
    this.persist();
    return updated;
  }

  delete(id: string): boolean {
    const existed = this.cache.delete(id);
    if (existed) this.persist();
    return existed;
  }

  has(id: string): boolean {
    return this.cache.has(id);
  }
}
