import type { Express } from "express";
import { readJSONFile, writeJSONFile } from "./jsonStore";

export interface CollectionOptions<T> {
  file: string;
  seed: T[];
  /** Property holding the record identity, e.g. "id" or "code". */
  idKey: string;
  /** Key used for the saved record in POST responses, e.g. "item". */
  responseKey: string;
  /** Compare identities case-insensitively (coupon codes). */
  caseInsensitiveId?: boolean;
  /** Register the upsert route (disabled for collections with a custom create route). */
  enableUpsert?: boolean;
  sort?: (a: T, b: T) => number;
  /** Applied to every read, e.g. to expire stale discounts. */
  transformOnRead?: (items: T[]) => T[];
  /** Coerces an incoming request body into a stored record. */
  normalize?: (body: any) => T;
}

// Registers the GET / upsert / delete trio shared by every JSON-backed collection.
export function registerCollectionRoutes<T extends Record<string, any>>(
  app: Express,
  basePath: string,
  options: CollectionOptions<T>
): void {
  const { file, seed, idKey, responseKey, caseInsensitiveId, enableUpsert = true } = options;
  const idLabel = idKey.charAt(0).toUpperCase() + idKey.slice(1);

  const identity = (value: unknown) =>
    caseInsensitiveId ? String(value ?? "").toUpperCase() : value;

  const readAll = (): T[] => {
    const items = readJSONFile<T[]>(file, seed);
    return options.transformOnRead ? options.transformOnRead(items) : items;
  };

  app.get(basePath, (req, res) => {
    const items = readAll();
    res.json(options.sort ? [...items].sort(options.sort) : items);
  });

  if (enableUpsert) {
    app.post(basePath, (req, res) => {
      const incoming = options.normalize ? options.normalize(req.body) : (req.body as T);
      if (!incoming || !incoming[idKey]) {
        return res.status(400).json({ error: `${idLabel} is required` });
      }

      const items = readAll();
      const index = items.findIndex((entry) => identity(entry[idKey]) === identity(incoming[idKey]));
      if (index === -1) {
        items.push(incoming);
      } else {
        items[index] = { ...items[index], ...incoming };
      }

      writeJSONFile(file, items);
      res.json({ status: "success", [responseKey]: incoming });
    });
  }

  app.post(`${basePath}/delete`, (req, res) => {
    const value = req.body?.[idKey];
    if (!value) {
      return res.status(400).json({ error: `${idLabel} is required` });
    }

    const items = readAll();
    writeJSONFile(file, items.filter((entry) => identity(entry[idKey]) !== identity(value)));
    res.json({ status: "success", [idKey]: value });
  });
}
