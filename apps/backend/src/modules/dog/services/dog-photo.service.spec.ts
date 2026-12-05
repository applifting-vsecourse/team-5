import 'multer';
import { BadRequestException } from '@nestjs/common';
import { dogPhotoEtag, DogPhotoService } from './dog-photo.service';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const sharp = require('sharp');

jest.mock('heic-convert', () => {
  return jest.fn().mockImplementation(async () => {
    // Return a dummy 10x10 jpeg buffer
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const s = require('sharp');
    return await s({
      create: {
        width: 10,
        height: 10,
        channels: 3,
        background: { r: 0, g: 255, b: 0 },
      },
    })
      .jpeg()
      .toBuffer();
  });
});

const createHeicBuffer = (width = 100, height = 100): Buffer => {
  const buf = Buffer.alloc(48);
  buf.writeUInt32BE(24, 0);
  buf.write('ftyp', 4, 'ascii');
  buf.write('heic', 8, 'ascii');
  // Write an ispe box: 4 bytes size (20), 4 bytes 'ispe', 4 bytes version+flags (0), 4 bytes width, 4 bytes height
  buf.writeUInt32BE(20, 24);
  buf.write('ispe', 28, 'ascii');
  buf.writeUInt32BE(0, 32);
  buf.writeUInt32BE(width, 36);
  buf.writeUInt32BE(height, 40);
  return buf;
};

describe('DogPhotoService', () => {
  let service: DogPhotoService;

  beforeEach(() => {
    service = new DogPhotoService();
  });

  it('rejects missing or empty file', async () => {
    await expect(
      service.processPhoto(null as unknown as Express.Multer.File),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.processPhoto({} as unknown as Express.Multer.File),
    ).rejects.toThrow(BadRequestException);
  });

  it.each(['', 'application/octet-stream'])(
    'accepts a valid phone photo with generic MIME %s',
    async (mimetype) => {
      const buffer = await sharp({
        create: { width: 12, height: 12, channels: 3, background: 'white' },
      })
        .jpeg()
        .toBuffer();
      const photo = await service.processPhoto({
        buffer,
        size: buffer.length,
        mimetype,
        originalname: 'phone.jpg',
      } as Express.Multer.File);
      expect((await sharp(photo.data).metadata()).format).toBe('webp');
    },
  );

  it('rejects files larger than 10MB', async () => {
    const largeFile = {
      buffer: Buffer.alloc(10 * 1024 * 1024 + 1),
      size: 10 * 1024 * 1024 + 1,
      mimetype: 'image/jpeg',
      originalname: 'large.jpg',
    } as Express.Multer.File;

    await expect(service.processPhoto(largeFile)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects unsupported file formats by mime or extension', async () => {
    const pdfFile = {
      buffer: Buffer.from('fake-pdf-content-longer-than-twelve-bytes'),
      size: 100,
      mimetype: 'application/pdf',
      originalname: 'document.pdf',
    } as Express.Multer.File;

    await expect(service.processPhoto(pdfFile)).rejects.toThrow(
      'Nepodporovaný formát souboru. Povolené formáty jsou JPG, PNG a HEIC/HEIF.',
    );
  });

  it('rejects files with allowed extension but invalid magic bytes (fake jpg)', async () => {
    const fakeJpg = {
      buffer: Buffer.from(
        'this is just plain text content masquerading as a jpeg',
      ),
      size: 50,
      mimetype: 'image/jpeg',
      originalname: 'malicious.jpg',
    } as Express.Multer.File;

    await expect(service.processPhoto(fakeJpg)).rejects.toThrow(
      'Nepodporovaný formát souboru. Povolené formáty jsou JPG, PNG a HEIC/HEIF.',
    );
  });

  it('rejects files where detected format contradicts file extension/mime', async () => {
    const pngBuffer = await sharp({
      create: {
        width: 10,
        height: 10,
        channels: 4,
        background: { r: 0, g: 0, b: 255, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const mismatchedFile = {
      buffer: pngBuffer,
      size: pngBuffer.length,
      mimetype: 'image/jpeg',
      originalname: 'photo.jpg',
    } as Express.Multer.File;

    await expect(service.processPhoto(mismatchedFile)).rejects.toThrow(
      'Obsah souboru neodpovídá deklarovanému typu obrázku.',
    );
  });

  it('rejects HEIC file exceeding maximum pixel dimensions', async () => {
    // 10000 x 10000 = 100 MP > 50 MP limit
    const hugeHeic = createHeicBuffer(10000, 10000);
    const file = {
      buffer: hugeHeic,
      size: hugeHeic.length,
      mimetype: 'image/heic',
      originalname: 'huge.heic',
    } as Express.Multer.File;

    await expect(service.processPhoto(file)).rejects.toThrow(
      'Rozměry obrázku překračují maximální povolený limit.',
    );
  });

  it('turns a valid JPEG into 500x500 WebP bytes with a content-hash ETag', async () => {
    const inputBuffer = await sharp({
      create: {
        width: 100,
        height: 50,
        channels: 3,
        background: { r: 255, g: 0, b: 0 },
      },
    })
      .jpeg()
      .toBuffer();

    const file = {
      buffer: inputBuffer,
      size: inputBuffer.length,
      mimetype: 'image/jpeg',
      originalname: 'photo.jpg',
    } as Express.Multer.File;

    const photo = await service.processPhoto(file);

    expect(photo.mimeType).toBe('image/webp');
    expect(photo.etag).toMatch(/^[0-9a-f]{32}$/);
    expect(photo.etag).toBe(dogPhotoEtag(photo.data));

    const metadata = await sharp(photo.data).metadata();
    expect(metadata.format).toBe('webp');
    expect(metadata.width).toBe(500);
    expect(metadata.height).toBe(500);
  });

  it('converts a valid HEIC file into 500x500 WebP bytes', async () => {
    const heicBuffer = createHeicBuffer(200, 200);
    const file = {
      buffer: heicBuffer,
      size: heicBuffer.length,
      mimetype: 'image/heic',
      originalname: 'photo.heic',
    } as Express.Multer.File;

    const photo = await service.processPhoto(file);

    const metadata = await sharp(photo.data).metadata();
    expect(metadata.format).toBe('webp');
    expect(metadata.width).toBe(500);
    expect(metadata.height).toBe(500);
  });

  it('gives different photos different ETags', async () => {
    const make = (background: string): Promise<Buffer> =>
      sharp({ create: { width: 20, height: 20, channels: 3, background } })
        .png()
        .toBuffer();
    const toFile = (buffer: Buffer): Express.Multer.File =>
      ({
        buffer,
        size: buffer.length,
        mimetype: 'image/png',
        originalname: 'photo.png',
      }) as Express.Multer.File;

    const red = await service.processPhoto(toFile(await make('red')));
    const blue = await service.processPhoto(toFile(await make('blue')));

    expect(red.etag).not.toBe(blue.etag);
  });
});
