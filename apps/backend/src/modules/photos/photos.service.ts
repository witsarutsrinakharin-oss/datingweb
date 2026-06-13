import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Photo } from './photo.entity';
import { PhotoRequest } from './photo-request.entity';
import { StorageService } from '../../shared/storage/storage.service';

@Injectable()
export class PhotosService {
  constructor(
    @InjectRepository(Photo) private photoRepo: Repository<Photo>,
    @InjectRepository(PhotoRequest) private requestRepo: Repository<PhotoRequest>,
    private storage: StorageService,
  ) {}

  async upload(
    userId: string,
    file: Express.Multer.File,
    isPrivate: boolean,
  ): Promise<Photo> {
    const folder = isPrivate ? 'private' : 'public';
    const key = await this.storage.upload(file.buffer, file.originalname, file.mimetype, folder);
    const url = this.storage.getPublicUrl(key);
    const photo = this.photoRepo.create({ userId, url, isPrivate });
    return this.photoRepo.save(photo);
  }

  async getUserPhotos(viewerId: string, ownerId: string): Promise<Photo[]> {
    const photos = await this.photoRepo.find({ where: { userId: ownerId } });

    if (viewerId === ownerId) return photos;

    const approved = await this.requestRepo.findOne({
      where: { requesterId: viewerId, targetId: ownerId, status: 'approved' },
    });

    return photos.filter((p) => !p.isPrivate || approved);
  }

  async delete(userId: string, photoId: string): Promise<void> {
    const photo = await this.photoRepo.findOne({ where: { id: photoId } });
    if (!photo) throw new NotFoundException('Photo not found');
    if (photo.userId !== userId) throw new ForbiddenException();
    await this.photoRepo.remove(photo);
  }

  async requestPrivatePhotos(requesterId: string, targetId: string): Promise<PhotoRequest> {
    const existing = await this.requestRepo.findOne({ where: { requesterId, targetId } });
    if (existing) return existing;
    const req = this.requestRepo.create({ requesterId, targetId });
    return this.requestRepo.save(req);
  }

  async getIncomingRequests(userId: string): Promise<PhotoRequest[]> {
    return this.requestRepo.find({
      where: { targetId: userId, status: 'pending' },
      relations: ['requester'],
    });
  }

  async respondToRequest(
    requestId: string,
    userId: string,
    status: 'approved' | 'rejected',
  ): Promise<PhotoRequest> {
    const req = await this.requestRepo.findOne({ where: { id: requestId, targetId: userId } });
    if (!req) throw new NotFoundException('Request not found');
    req.status = status;
    return this.requestRepo.save(req);
  }
}
