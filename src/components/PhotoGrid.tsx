import type { Photo } from "@/lib/types";

/**
 * Photos attached to a note. Served through /api/photo/[id] rather than as
 * static files, so they stay behind the session like everything else.
 */
export function PhotoGrid({ photos, alt }: { photos: Photo[]; alt: string }) {
  if (photos.length === 0) return null;

  return (
    <div
      className={`mt-2 grid gap-1.5 ${photos.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}
    >
      {photos.map((photo) => (
        <a
          key={photo.id}
          href={`/api/photo/${photo.id}`}
          target="_blank"
          rel="noreferrer"
          className="block overflow-hidden rounded-xl border border-line"
        >
          {/* Plain <img>: these are user photos of unknown size served from
              our own route, so next/image's optimiser buys nothing here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/photo/${photo.id}`}
            alt={alt}
            loading="lazy"
            className="max-h-80 w-full bg-black/30 object-cover"
          />
        </a>
      ))}
    </div>
  );
}
