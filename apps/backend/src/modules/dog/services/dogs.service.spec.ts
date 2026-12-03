import 'multer';
import { Dog } from '@/modules/dog/domain/dog';
import { DogRepository } from '@/modules/dog/repositories/dog.repository';
import { DogAccessService } from '@/modules/dog/services/dog-access.service';
import { Identity } from '@/shared/auth/domain/identity';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { mock } from 'jest-mock-extended';
import { DogPhotoService } from './dog-photo.service';
import { DogsService } from './dogs.service';

const aDog = (overrides: Partial<Dog> = {}): Dog => ({
  id: 'd1',
  name: 'Rex',
  breed: 'Border kolie',
  color: 1,
  photoUrl: null,
  ownerId: 'u1',
  isArchived: false,
  disciplines: [],
  createdAt: new Date('2026-01-01T12:00:00Z'),
  updatedAt: new Date('2026-01-01T12:00:00Z'),
  ...overrides,
});

describe('DogsService', () => {
  it.each(['trainer', 'admin'])(
    'rejects own-dog creation for %s',
    async (role) => {
      const repository = mock<DogRepository>();
      const service = new DogsService(repository, mock<DogAccessService>());
      await expect(
        service.createDog({ id: 'trainer', role } as Identity, {
          name: 'Argo',
          color: 1,
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repository.createDog).not.toHaveBeenCalled();
    },
  );

  it('returns dogs from the repository for the given user', async () => {
    const dogs = [aDog()];
    const repository = mock<DogRepository>();
    repository.getDogsByOwnerId.mockResolvedValue(dogs);

    const service = new DogsService(repository, mock<DogAccessService>());
    const user = { id: 'u1' } as Identity;

    await expect(service.getDogs(user)).resolves.toEqual(dogs);
    expect(repository.getDogsByOwnerId).toHaveBeenCalledWith('u1', {});
  });

  it('lists archived dogs when asked (#57)', async () => {
    const dogs = [aDog({ isArchived: true })];
    const repository = mock<DogRepository>();
    repository.getDogsByOwnerId.mockResolvedValue(dogs);

    const service = new DogsService(repository, mock<DogAccessService>());
    const user = { id: 'u1' } as Identity;

    await expect(service.getDogs(user, { archived: true })).resolves.toEqual(
      dogs,
    );
    expect(repository.getDogsByOwnerId).toHaveBeenCalledWith('u1', {
      archived: true,
    });
  });

  it('archives an owned dog (#57)', async () => {
    const archived = aDog({ isArchived: true });
    const repository = mock<DogRepository>();
    const dogAccess = mock<DogAccessService>();
    dogAccess.getOwnedDog.mockResolvedValue(aDog());
    repository.setArchived.mockResolvedValue(archived);

    const service = new DogsService(repository, dogAccess);
    const user = { id: 'u1' } as Identity;

    await expect(service.archiveDog(user, 'd1')).resolves.toEqual(archived);
    expect(repository.setArchived).toHaveBeenCalledWith('d1', 'u1', true);
  });

  it('restores an archived dog (#57)', async () => {
    const restored = aDog({ isArchived: false });
    const repository = mock<DogRepository>();
    const dogAccess = mock<DogAccessService>();
    dogAccess.getOwnedDog.mockResolvedValue(aDog({ isArchived: true }));
    repository.setArchived.mockResolvedValue(restored);

    const service = new DogsService(repository, dogAccess);
    const user = { id: 'u1' } as Identity;

    await expect(service.restoreDog(user, 'd1')).resolves.toEqual(restored);
    expect(repository.setArchived).toHaveBeenCalledWith('d1', 'u1', false);
  });

  it('creates a dog owned by the signed-in user', async () => {
    const created = aDog({ id: 'd2', name: 'Alík', breed: 'Kolie', color: 2 });
    const repository = mock<DogRepository>();
    repository.createDog.mockResolvedValue(created);

    const service = new DogsService(repository, mock<DogAccessService>());
    const user = { id: 'u1' } as Identity;

    await expect(
      service.createDog(user, {
        name: '  Alík  ',
        breed: '  Kolie  ',
        color: 2,
      }),
    ).resolves.toEqual(created);

    expect(repository.createDog).toHaveBeenCalledWith({
      name: 'Alík',
      breed: 'Kolie',
      color: 2,
      ownerId: 'u1',
      disciplines: [],
    });
  });

  it('creates a dog with sanitized disciplines', async () => {
    const created = aDog({
      id: 'd2',
      name: 'Alík',
      disciplines: ['Agility', 'Canicross'],
    });
    const repository = mock<DogRepository>();
    repository.createDog.mockResolvedValue(created);

    const service = new DogsService(repository, mock<DogAccessService>());
    const user = { id: 'u1' } as Identity;

    await expect(
      service.createDog(user, {
        name: 'Alík',
        color: 2,
        disciplines: ['  Agility  ', 'Agility', '', '   ', 'Canicross'],
      }),
    ).resolves.toEqual(created);

    expect(repository.createDog).toHaveBeenCalledWith({
      name: 'Alík',
      breed: null,
      color: 2,
      ownerId: 'u1',
      disciplines: ['Agility', 'Canicross'],
    });
  });

  it('creates a dog with case-insensitively deduplicated disciplines', async () => {
    const created = aDog({
      id: 'd2',
      name: 'Alík',
      disciplines: ['Canicross'],
    });
    const repository = mock<DogRepository>();
    repository.createDog.mockResolvedValue(created);

    const service = new DogsService(repository, mock<DogAccessService>());
    const user = { id: 'u1' } as Identity;

    await service.createDog(user, {
      name: 'Alík',
      color: 2,
      disciplines: ['Canicross', 'canicross', '  CANICROSS  '],
    });

    expect(repository.createDog).toHaveBeenCalledWith(
      expect.objectContaining({
        disciplines: ['Canicross'],
      }),
    );
  });

  it('creates a dog without a breed if not provided', async () => {
    const created = aDog({ id: 'd3', name: 'Baryk', breed: null, color: 3 });
    const repository = mock<DogRepository>();
    repository.createDog.mockResolvedValue(created);

    const service = new DogsService(repository, mock<DogAccessService>());
    const user = { id: 'u1' } as Identity;

    await expect(
      service.createDog(user, { name: 'Baryk', color: 3 }),
    ).resolves.toEqual(created);

    expect(repository.createDog).toHaveBeenCalledWith({
      name: 'Baryk',
      breed: null,
      color: 3,
      ownerId: 'u1',
      disciplines: [],
    });
  });

  it('returns a dog by ID through the access rules (owner or shared trainer)', async () => {
    const dog = aDog({ id: 'd1' });
    const dogAccess = mock<DogAccessService>();
    dogAccess.getAccessibleDog.mockResolvedValue(dog);

    const service = new DogsService(mock<DogRepository>(), dogAccess);
    const user = { id: 'u1' } as Identity;

    await expect(service.getDogById(user, 'd1')).resolves.toEqual(dog);
    expect(dogAccess.getAccessibleDog).toHaveBeenCalledWith(user, 'd1');
  });

  it('throws NotFoundException when the dog is not accessible', async () => {
    const dogAccess = mock<DogAccessService>();
    dogAccess.getAccessibleDog.mockRejectedValue(new NotFoundException());

    const service = new DogsService(mock<DogRepository>(), dogAccess);
    const user = { id: 'u1' } as Identity;

    await expect(service.getDogById(user, 'non-existent')).rejects.toThrow(
      NotFoundException,
    );
  });

  describe('updateDog', () => {
    it('persists profile facts and clears them when the owner removes them', async () => {
      const repository = mock<DogRepository>();
      const access = mock<DogAccessService>();
      access.getOwnedDog.mockResolvedValue(aDog());
      repository.updateDog.mockResolvedValue(aDog());
      const service = new DogsService(repository, access);
      const owner = { id: 'u1' } as Identity;
      await service.updateDog(owner, 'd1', {
        birthDate: '2020-01-01',
        weightKg: 21.45,
      });
      expect(repository.updateDog).toHaveBeenLastCalledWith(
        'd1',
        'u1',
        expect.objectContaining({ birthDate: '2020-01-01', weightKg: 21.45 }),
      );
      await service.updateDog(owner, 'd1', { birthDate: '', weightKg: null });
      expect(repository.updateDog).toHaveBeenLastCalledWith(
        'd1',
        'u1',
        expect.objectContaining({ birthDate: null, weightKg: null }),
      );
    });
    it('lets the owner edit the dog', async () => {
      const updated = aDog({ name: 'Rexík' });
      const repository = mock<DogRepository>();
      repository.updateDog.mockResolvedValue(updated);
      const dogAccess = mock<DogAccessService>();
      dogAccess.getOwnedDog.mockResolvedValue(aDog());

      const service = new DogsService(repository, dogAccess);
      const owner = { id: 'u1' } as Identity;

      await expect(
        service.updateDog(owner, 'd1', { name: ' Rexík ' }),
      ).resolves.toEqual(updated);
      expect(dogAccess.getOwnedDog).toHaveBeenCalledWith(owner, 'd1');
      expect(repository.updateDog).toHaveBeenCalledWith(
        'd1',
        'u1',
        expect.objectContaining({ name: 'Rexík' }),
      );
    });

    it('updates a dog with sanitized disciplines', async () => {
      const updated = aDog({
        disciplines: ['Obedience', 'Flyball'],
      });
      const repository = mock<DogRepository>();
      const dogAccess = mock<DogAccessService>();
      repository.updateDog.mockResolvedValue(updated);
      dogAccess.getOwnedDog.mockResolvedValue(aDog());

      const service = new DogsService(repository, dogAccess);
      const user = { id: 'u1' } as Identity;

      await expect(
        service.updateDog(user, 'd1', {
          disciplines: [' Obedience ', 'Obedience', '   ', 'Flyball'],
        }),
      ).resolves.toEqual(updated);

      expect(dogAccess.getOwnedDog).toHaveBeenCalledWith(user, 'd1');
      expect(repository.updateDog).toHaveBeenCalledWith('d1', 'u1', {
        name: undefined,
        breed: undefined,
        color: undefined,
        disciplines: ['Obedience', 'Flyball'],
      });
    });

    it('does not let a trainer with a share edit the dog (403)', async () => {
      const repository = mock<DogRepository>();
      const dogAccess = mock<DogAccessService>();
      dogAccess.getOwnedDog.mockRejectedValue(new ForbiddenException());

      const service = new DogsService(repository, dogAccess);
      const trainer = { id: 'u9' } as Identity;

      await expect(
        service.updateDog(trainer, 'd1', { name: 'Hacked' }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.updateDog).not.toHaveBeenCalled();
    });

    it("reports another user's dog as not found (404)", async () => {
      const repository = mock<DogRepository>();
      const dogAccess = mock<DogAccessService>();
      dogAccess.getOwnedDog.mockRejectedValue(new NotFoundException());

      const service = new DogsService(repository, dogAccess);
      const stranger = { id: 'u2' } as Identity;

      await expect(
        service.updateDog(stranger, 'd1', { name: 'Hacked' }),
      ).rejects.toThrow(NotFoundException);
      expect(repository.updateDog).not.toHaveBeenCalled();
    });
  });

  describe('uploadPhoto', () => {
    const photo = {
      data: Buffer.from('webp'),
      mimeType: 'image/webp',
      etag: 'abc123',
    };
    const file = {
      buffer: Buffer.from('fake-image'),
      mimetype: 'image/jpeg',
      originalname: 'photo.jpg',
      size: 1000,
    } as Express.Multer.File;

    it('processes the upload and stores it in the database with the dog', async () => {
      const updatedDog = aDog({ photoUrl: '/dogs/d1/photo?v=abc123' });
      const repository = mock<DogRepository>();
      const photoService = mock<DogPhotoService>();
      repository.getDogById.mockResolvedValue(aDog());
      photoService.processPhoto.mockResolvedValue(photo);
      repository.savePhoto.mockResolvedValue(updatedDog);

      const service = new DogsService(
        repository,
        mock<DogAccessService>(),
        photoService,
      );
      const result = await service.uploadPhoto(
        { id: 'u1' } as Identity,
        'd1',
        file,
      );

      expect(result).toEqual(updatedDog);
      expect(repository.getDogById).toHaveBeenCalledWith('d1', 'u1');
      expect(photoService.processPhoto).toHaveBeenCalledWith(file);
      expect(repository.savePhoto).toHaveBeenCalledWith('d1', 'u1', photo);
    });

    it('throws NotFoundException and processes nothing when the dog is not owned by the user', async () => {
      const repository = mock<DogRepository>();
      const photoService = mock<DogPhotoService>();
      repository.getDogById.mockResolvedValue(null);

      const service = new DogsService(
        repository,
        mock<DogAccessService>(),
        photoService,
      );

      await expect(
        service.uploadPhoto({ id: 'u1' } as Identity, 'd99', file),
      ).rejects.toThrow(NotFoundException);
      expect(photoService.processPhoto).not.toHaveBeenCalled();
      expect(repository.savePhoto).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the dog was archived or deleted meanwhile', async () => {
      const repository = mock<DogRepository>();
      const photoService = mock<DogPhotoService>();
      repository.getDogById.mockResolvedValue(aDog());
      photoService.processPhoto.mockResolvedValue(photo);
      repository.savePhoto.mockResolvedValue(null);

      const service = new DogsService(
        repository,
        mock<DogAccessService>(),
        photoService,
      );

      await expect(
        service.uploadPhoto({ id: 'u1' } as Identity, 'd1', file),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('deletePhoto', () => {
    it('removes the stored photo and clears photoUrl', async () => {
      const updatedDog = aDog({ photoUrl: null });
      const repository = mock<DogRepository>();
      repository.removePhoto.mockResolvedValue(updatedDog);

      const service = new DogsService(repository, mock<DogAccessService>());
      const result = await service.deletePhoto({ id: 'u1' } as Identity, 'd1');

      expect(result).toEqual(updatedDog);
      expect(repository.removePhoto).toHaveBeenCalledWith('d1', 'u1');
    });

    it('throws NotFoundException when dog is not owned by user', async () => {
      const repository = mock<DogRepository>();
      repository.removePhoto.mockResolvedValue(null);

      const service = new DogsService(repository, mock<DogAccessService>());

      await expect(
        service.deletePhoto({ id: 'u1' } as Identity, 'd99'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getPhoto', () => {
    it('returns the photo the user may see', async () => {
      const photo = {
        data: Buffer.from('webp'),
        mimeType: 'image/webp',
        etag: 'abc',
      };
      const repository = mock<DogRepository>();
      repository.getPhotoWithAccess.mockResolvedValue(photo);

      const service = new DogsService(repository, mock<DogAccessService>());

      await expect(
        service.getPhoto({ id: 'trainer' } as Identity, 'd1'),
      ).resolves.toBe(photo);
      expect(repository.getPhotoWithAccess).toHaveBeenCalledWith(
        'd1',
        'trainer',
      );
    });

    it('throws NotFoundException for a missing photo or a dog the user may not see', async () => {
      const repository = mock<DogRepository>();
      repository.getPhotoWithAccess.mockResolvedValue(null);

      const service = new DogsService(repository, mock<DogAccessService>());

      await expect(
        service.getPhoto({ id: 'stranger' } as Identity, 'd1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteDog', () => {
    it('removes the dog from the repository (the photo cascades with it)', async () => {
      const existingDog = aDog({ photoUrl: '/dogs/d1/photo?v=abc' });
      const repository = mock<DogRepository>();
      repository.getDogById.mockResolvedValue(existingDog);
      repository.deleteDog.mockResolvedValue(existingDog);

      const service = new DogsService(repository, mock<DogAccessService>());
      const result = await service.deleteDog({ id: 'u1' } as Identity, 'd1');

      expect(result).toEqual(existingDog);
      expect(repository.deleteDog).toHaveBeenCalledWith('d1', 'u1');
    });

    it('throws NotFoundException when dog to delete is not found', async () => {
      const repository = mock<DogRepository>();
      repository.getDogById.mockResolvedValue(null);

      const service = new DogsService(repository, mock<DogAccessService>());

      await expect(
        service.deleteDog({ id: 'u1' } as Identity, 'd99'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
