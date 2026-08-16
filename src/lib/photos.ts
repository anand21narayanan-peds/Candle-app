import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

/**
 * Photos live as files next to the database rather than as blobs inside it, so
 * the SQLite file stays small and quick, and a backup is still one folder.
 */
const DB_PATH =
  process.env.CANDLE_DB_PATH ?? path.join(process.cwd(), "data", "candle.db");

export const PHOTO_DIR = path.join(path.dirname(DB_PATH), "photos");

export const MAX_PHOTO_BYTES = 12 * 1024 * 1024;
export const MAX_PHOTOS_PER_NOTE = 4;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/heif": "heif",
};

export function isAllowedImage(type: string): boolean {
  return type in EXTENSIONS;
}

export type StoredPhoto = { file: string; mime: string; bytes: number };

/** Writes one upload to disk under a random name. Returns null if unusable. */
export async function storePhoto(upload: File): Promise<StoredPhoto | null> {
  if (!isAllowedImage(upload.type)) return null;
  if (upload.size === 0 || upload.size > MAX_PHOTO_BYTES) return null;

  await fs.mkdir(PHOTO_DIR, { recursive: true });

  const name = `${crypto.randomBytes(16).toString("hex")}.${EXTENSIONS[upload.type]}`;
  const bytes = Buffer.from(await upload.arrayBuffer());
  await fs.writeFile(path.join(PHOTO_DIR, name), bytes);

  return { file: name, mime: upload.type, bytes: bytes.length };
}

/** Reads a stored photo. The name is checked so it can't escape PHOTO_DIR. */
export async function readPhoto(file: string): Promise<Buffer | null> {
  if (!/^[a-f0-9]{32}\.[a-z]{3,4}$/.test(file)) return null;
  try {
    return await fs.readFile(path.join(PHOTO_DIR, file));
  } catch {
    return null;
  }
}

export async function deletePhotoFiles(files: string[]): Promise<void> {
  await Promise.all(
    files.map((file) =>
      /^[a-f0-9]{32}\.[a-z]{3,4}$/.test(file)
        ? fs.rm(path.join(PHOTO_DIR, file), { force: true })
        : Promise.resolve(),
    ),
  );
}
