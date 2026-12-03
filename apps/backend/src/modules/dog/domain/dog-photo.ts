// A dog's profile photo as stored in the database (ADR 0003): a 500×500 WebP.
export type StoredDogPhoto = {
  data: Buffer;
  mimeType: string;
  // Content hash: the ETag and the cache-busting `v` of the photo URL.
  etag: string;
};

// The photo is served by the API (DogsController GET :id/photo), so the stored
// URL is relative to the API base. The hash changes with every upload, which
// lets the browser cache each version for good.
export function dogPhotoUrl(dogId: string, etag: string): string {
  return `/dogs/${encodeURIComponent(dogId)}/photo?v=${etag}`;
}
