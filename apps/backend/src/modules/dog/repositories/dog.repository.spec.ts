import { PrismaService } from '@/core/prisma/prisma.service';
import { Prisma } from '@/generated/prisma/client';
import { mockDeep } from 'jest-mock-extended';
import { DogRepository } from './dog.repository';

const prismaDog = {
  id: 'd1',
  name: 'Rex',
  breed: null,
  birthDate: null,
  weightKg: null,
  color: 1,
  photoUrl: '/dogs/d1/photo?v=abc',
  ownerId: 'u1',
  isArchived: false,
  disciplines: [],
  weeklyTarget: 3,
  createdAt: new Date('2026-01-01T12:00:00Z'),
  updatedAt: new Date('2026-01-01T12:00:00Z'),
  shares: [],
};

function setup(): {
  prisma: ReturnType<typeof mockDeep<PrismaService>>;
  tx: ReturnType<typeof mockDeep<Prisma.TransactionClient>>;
  repository: DogRepository;
} {
  const prisma = mockDeep<PrismaService>();
  const tx = mockDeep<Prisma.TransactionClient>();
  prisma.$transaction.mockImplementation(((fn: (t: typeof tx) => unknown) =>
    fn(tx)) as never);
  return { prisma, tx, repository: new DogRepository(prisma) };
}

describe('DogRepository photos (ADR 0003)', () => {
  const photo = {
    data: Buffer.from('webp'),
    mimeType: 'image/webp',
    etag: 'abc',
  };

  it('stores the bytes and the versioned URL in one transaction', async () => {
    const { tx, repository } = setup();
    tx.dog.findFirst.mockResolvedValue({ id: 'd1' } as never);
    tx.dog.update.mockResolvedValue(prismaDog as never);

    const dog = await repository.savePhoto('d1', 'u1', photo);

    expect(tx.dog.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'd1', ownerId: 'u1', isArchived: false },
      }),
    );
    expect(tx.dogPhoto.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { dogId: 'd1' },
        create: expect.objectContaining({ dogId: 'd1', etag: 'abc' }),
        update: expect.objectContaining({ etag: 'abc' }),
      }),
    );
    expect(tx.dog.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { photoUrl: '/dogs/d1/photo?v=abc' } }),
    );
    expect(dog?.photoUrl).toBe('/dogs/d1/photo?v=abc');
  });

  it('stores nothing for a dog that is not the user’s or is archived', async () => {
    const { tx, repository } = setup();
    tx.dog.findFirst.mockResolvedValue(null);

    await expect(repository.savePhoto('d1', 'u2', photo)).resolves.toBeNull();
    expect(tx.dogPhoto.upsert).not.toHaveBeenCalled();
    expect(tx.dog.update).not.toHaveBeenCalled();
  });

  it('removes the bytes and clears the URL together', async () => {
    const { tx, repository } = setup();
    tx.dog.findFirst.mockResolvedValue({ id: 'd1' } as never);
    tx.dog.update.mockResolvedValue({ ...prismaDog, photoUrl: null } as never);

    const dog = await repository.removePhoto('d1', 'u1');

    expect(tx.dogPhoto.deleteMany).toHaveBeenCalledWith({
      where: { dogId: 'd1' },
    });
    expect(tx.dog.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { photoUrl: null } }),
    );
    expect(dog?.photoUrl).toBeNull();
  });

  it('reads a photo only for the owner or a trainer of an active dog', async () => {
    const { prisma, repository } = setup();
    prisma.dogPhoto.findFirst.mockResolvedValue({
      data: new Uint8Array([1, 2, 3]),
      mimeType: 'image/webp',
      etag: 'abc',
    } as never);

    const result = await repository.getPhotoWithAccess('d1', 'trainer');

    expect(prisma.dogPhoto.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          dogId: 'd1',
          dog: {
            OR: [
              { ownerId: 'trainer' },
              {
                isArchived: false,
                shares: { some: { trainerId: 'trainer' } },
              },
            ],
          },
        },
      }),
    );
    expect(Buffer.isBuffer(result?.data)).toBe(true);
    expect(result?.etag).toBe('abc');
  });
});
