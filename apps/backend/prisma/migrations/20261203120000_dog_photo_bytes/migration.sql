-- Dog photos move from the container disk into the database (ADR 0003, #294).
CREATE TABLE "dog_photo" (
    "dogId" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "mimeType" VARCHAR(50) NOT NULL DEFAULT 'image/webp',
    "etag" VARCHAR(64) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dog_photo_pkey" PRIMARY KEY ("dogId")
);

ALTER TABLE "dog_photo" ADD CONSTRAINT "dog_photo_dogId_fkey" FOREIGN KEY ("dogId") REFERENCES "dog"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- One-off cleanup of orphaned photoUrl values: every legacy disk path points at
-- a file that the next deploy no longer has (staging has no persistent volume),
-- so they are all cleared and owners upload the photo again.
UPDATE "dog" SET "photoUrl" = NULL
WHERE "photoUrl" LIKE '/uploads/%' OR "photoUrl" LIKE '/api/uploads/%';
