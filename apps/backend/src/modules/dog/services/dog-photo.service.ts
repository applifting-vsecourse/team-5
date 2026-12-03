import 'multer';
import { createHash } from 'crypto';
import * as path from 'path';
import { StoredDogPhoto } from '@/modules/dog/domain/dog-photo';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import convert from 'heic-convert';
import sharp from 'sharp';

export const MAX_DOG_PHOTO_SIZE = 10 * 1024 * 1024; // 10 MB
export const MAX_DOG_PHOTO_PIXELS = 50_000_000; // 50 megapixels (e.g. up to 48MP phone cameras)

export const ALLOWED_DOG_PHOTO_MIMES = [
  'image/jpeg',
  'image/png',
  'image/heic',
  'image/heif',
];
export const ALLOWED_DOG_PHOTO_EXTS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.heic',
  '.heif',
];

export function detectImageFormat(
  buffer: Buffer,
): 'jpeg' | 'png' | 'heic' | null {
  if (!buffer || buffer.length < 12) return null;

  // JPEG: 0xFF, 0xD8, 0xFF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }

  // PNG: 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  // HEIC/HEIF: offset 4 'ftyp'
  if (
    buffer[4] === 0x66 &&
    buffer[5] === 0x74 &&
    buffer[6] === 0x79 &&
    buffer[7] === 0x70
  ) {
    const brand = buffer.toString('latin1', 8, 12).trim().toLowerCase();
    const allowedBrands = [
      'heic',
      'heix',
      'hevc',
      'hevx',
      'heim',
      'heis',
      'mif1',
      'msf1',
    ];
    if (allowedBrands.includes(brand)) {
      return 'heic';
    }
  }

  return null;
}

export function getHeicDimensions(
  buffer: Buffer,
): { width: number; height: number } | null {
  if (!buffer || buffer.length < 24) return null;
  const ispeIndex = buffer.indexOf(Buffer.from('ispe'));
  if (ispeIndex === -1 || ispeIndex + 16 > buffer.length) {
    return null;
  }
  const width = buffer.readUInt32BE(ispeIndex + 8);
  const height = buffer.readUInt32BE(ispeIndex + 12);
  if (width > 0 && height > 0) {
    return { width, height };
  }
  return null;
}

export const DOG_PHOTO_MIME = 'image/webp';

export function dogPhotoEtag(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex').slice(0, 32);
}

@Injectable()
export class DogPhotoService {
  private readonly logger = new Logger(DogPhotoService.name);

  // Validates the upload and turns it into a 500×500 WebP. Storing it is the
  // repository's job (ADR 0003).
  async processPhoto(file: Express.Multer.File): Promise<StoredDogPhoto> {
    if (!file || !file.buffer) {
      throw new BadRequestException('Soubor nebyl poskytnut.');
    }

    if (
      file.size > MAX_DOG_PHOTO_SIZE ||
      file.buffer.length > MAX_DOG_PHOTO_SIZE
    ) {
      throw new BadRequestException(
        'Soubor je příliš velký. Maximální povolená velikost je 10 MB.',
      );
    }

    const mime = (file.mimetype || '').toLowerCase();
    const ext = path.extname(file.originalname || '').toLowerCase();

    // Some phones send HEIC/JPEG files without a MIME type. The extension and
    // detected file bytes are still required; generic MIME is only a fallback.
    const isAllowedMime =
      ALLOWED_DOG_PHOTO_MIMES.includes(mime) ||
      mime === '' ||
      mime === 'application/octet-stream';
    const isAllowedExt = ALLOWED_DOG_PHOTO_EXTS.includes(ext);
    const detectedFormat = detectImageFormat(file.buffer);

    if (!detectedFormat || !isAllowedMime || !isAllowedExt) {
      throw new BadRequestException(
        'Nepodporovaný formát souboru. Povolené formáty jsou JPG, PNG a HEIC/HEIF.',
      );
    }

    const formats = {
      jpeg: { extensions: ['.jpg', '.jpeg'], mimes: ['image/jpeg'] },
      png: { extensions: ['.png'], mimes: ['image/png'] },
      heic: {
        extensions: ['.heic', '.heif'],
        mimes: ['image/heic', 'image/heif'],
      },
    };
    const format = formats[detectedFormat];
    const hasSpecificMime = mime !== '' && mime !== 'application/octet-stream';
    if (
      !format.extensions.includes(ext) ||
      (hasSpecificMime && !format.mimes.includes(mime))
    ) {
      throw new BadRequestException(
        'Obsah souboru neodpovídá deklarovanému typu obrázku.',
      );
    }

    let inputBuffer: Buffer = file.buffer;

    if (detectedFormat === 'heic') {
      const dimensions = getHeicDimensions(file.buffer);
      if (
        dimensions &&
        dimensions.width * dimensions.height > MAX_DOG_PHOTO_PIXELS
      ) {
        throw new BadRequestException(
          'Rozměry obrázku překračují maximální povolený limit.',
        );
      }

      try {
        const converted = await convert({
          buffer: file.buffer,
          format: 'JPEG',
          quality: 1,
        });
        inputBuffer = Buffer.from(converted);
      } catch (err) {
        this.logger.error('Chyba při převodu HEIC souboru', err);
        throw new BadRequestException('Nepodařilo se zpracovat HEIC obrázek.');
      }
    }

    let webpBuffer: Buffer;
    try {
      webpBuffer = await sharp(inputBuffer, {
        limitInputPixels: MAX_DOG_PHOTO_PIXELS,
      })
        .rotate()
        .resize(500, 500, { fit: 'cover', position: 'centre' })
        .webp({ quality: 85 })
        .toBuffer();
    } catch (err) {
      this.logger.error('Chyba při zpracování obrázku', err);
      throw new BadRequestException('Neplatný nebo poškozený soubor obrázku.');
    }

    return {
      data: webpBuffer,
      mimeType: DOG_PHOTO_MIME,
      etag: dogPhotoEtag(webpBuffer),
    };
  }
}
