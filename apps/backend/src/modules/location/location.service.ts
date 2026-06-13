import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserLocation } from './location.entity';

const DISTANCE_BUCKETS = [
  { max: 1, label: '< 1 km' },
  { max: 2, label: '~2 km' },
  { max: 5, label: '~5 km' },
  { max: 10, label: '~10 km' },
  { max: Infinity, label: '> 10 km' },
];

function bucketDistance(km: number): string {
  for (const b of DISTANCE_BUCKETS) {
    if (km <= b.max) return b.label;
  }
  return '> 10 km';
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

@Injectable()
export class LocationService {
  constructor(
    @InjectRepository(UserLocation) private locationRepo: Repository<UserLocation>,
  ) {}

  async upsert(userId: string, lat: number, lng: number): Promise<void> {
    // Round to 4 decimal places (~11m) — never store exact coords
    const roundedLat = Math.round(lat * 1e4) / 1e4;
    const roundedLng = Math.round(lng * 1e4) / 1e4;

    let loc = await this.locationRepo.findOne({ where: { userId } });
    if (loc) {
      loc.lat = roundedLat;
      loc.lng = roundedLng;
    } else {
      loc = this.locationRepo.create({ userId, lat: roundedLat, lng: roundedLng });
    }
    await this.locationRepo.save(loc);
  }

  async remove(userId: string): Promise<void> {
    await this.locationRepo.delete({ userId });
  }

  async findNearby(
    userId: string,
    radiusKm: number,
    filters: { gender?: string; minAge?: number; maxAge?: number; onlineOnly?: boolean },
  ): Promise<Array<{ userId: string; distance: string }>> {
    const myLoc = await this.locationRepo.findOne({ where: { userId } });
    if (!myLoc) return [];

    const all = await this.locationRepo
      .createQueryBuilder('loc')
      .innerJoinAndSelect('loc.user', 'user')
      .leftJoinAndSelect('user.settings', 'settings', 'settings.user_id = user.id')
      .where('loc.user_id != :userId', { userId })
      .andWhere('user.is_banned = false')
      .andWhere('user.is_suspended = false')
      .getMany();

    const now = new Date();
    const results: Array<{ userId: string; distance: string; km: number }> = [];

    for (const loc of all) {
      const user = (loc as any).user;
      if (!user) continue;

      const settings = (user as any).settings;
      if (!settings?.shareLocation) continue;
      if (filters.onlineOnly && !user.isOnline) continue;
      if (filters.gender && user.gender !== filters.gender) continue;

      if (filters.minAge || filters.maxAge) {
        const age = Math.floor(
          (now.getTime() - new Date(user.birthDate).getTime()) / (365.25 * 24 * 3600 * 1000),
        );
        if (filters.minAge && age < filters.minAge) continue;
        if (filters.maxAge && age > filters.maxAge) continue;
      }

      const km = haversineKm(Number(myLoc.lat), Number(myLoc.lng), Number(loc.lat), Number(loc.lng));
      if (km > radiusKm) continue;

      results.push({ userId: user.id, distance: bucketDistance(km), km });
    }

    return results.sort((a, b) => a.km - b.km).map(({ userId, distance }) => ({ userId, distance }));
  }
}
