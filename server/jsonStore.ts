import fs from "fs";
import path from "path";

// Local persistence folder shared by every JSON collection.
export const DATA_DIR = path.join(process.cwd(), "data");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function dataFile(name: string): string {
  return path.join(DATA_DIR, name);
}

export function readJSONFile<T>(filePath: string, defaultValue: T): T {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(content) as T;
    }
  } catch (err) {
    console.error(`Error reading file ${filePath}:`, err);
  }
  return defaultValue;
}

export function writeJSONFile<T>(filePath: string, data: T): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error(`Error writing file ${filePath}:`, err);
  }
}

// Writes the seed content only when the collection has never been created.
export function seedJSONFile<T>(filePath: string, seed: T): void {
  if (!fs.existsSync(filePath)) {
    writeJSONFile(filePath, seed);
  }
}
