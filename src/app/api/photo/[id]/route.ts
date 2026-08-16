import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { readPhoto } from "@/lib/photos";

/**
 * Serves a note's photo. Behind the session like everything else — the photos
 * folder is never exposed as static files.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await currentUser())) {
    return new Response("Not signed in", { status: 401 });
  }

  const { id } = await params;
  const photo = db()
    .prepare("SELECT file, mime FROM photos WHERE id = ?")
    .get(Number(id)) as { file: string; mime: string } | undefined;

  if (!photo) return new Response("Not found", { status: 404 });

  const bytes = await readPhoto(photo.file);
  if (!bytes) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": photo.mime,
      "Content-Length": String(bytes.length),
      // Filenames are random and content never changes, so this is safe.
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
