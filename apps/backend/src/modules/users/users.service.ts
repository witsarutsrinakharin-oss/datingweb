import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { UserSettings } from './user-settings.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private usersRepo: Repository<User>,
    @InjectRepository(UserSettings) private settingsRepo: Repository<UserSettings>,
  ) {}

  async findById(id: string): Promise<User> {
    const user = await this.usersRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { email } });
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { googleId } });
  }

  async findByFacebookId(facebookId: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { facebookId } });
  }

  async create(data: Partial<User>): Promise<User> {
    const user = this.usersRepo.create(data);
    const saved = await this.usersRepo.save(user);
    await this.settingsRepo.save(this.settingsRepo.create({ userId: saved.id }));
    return saved;
  }

  async update(id: string, data: Partial<User>): Promise<User> {
    await this.usersRepo.update(id, data);
    return this.findById(id);
  }

  async getSettings(userId: string): Promise<UserSettings> {
    let settings = await this.settingsRepo.findOne({ where: { userId } });
    if (!settings) {
      settings = await this.settingsRepo.save(this.settingsRepo.create({ userId }));
    }
    return settings;
  }

  async updateSettings(userId: string, data: Partial<UserSettings>): Promise<UserSettings> {
    let settings = await this.settingsRepo.findOne({ where: { userId } });
    if (!settings) {
      settings = this.settingsRepo.create({ userId, ...data });
    } else {
      Object.assign(settings, data);
    }
    return this.settingsRepo.save(settings);
  }

  async setOnlineStatus(userId: string, isOnline: boolean): Promise<void> {
    await this.usersRepo.update(userId, {
      isOnline,
      lastActiveAt: new Date(),
    });
  }

  safeUser(user: User) {
    const { passwordHash, googleId, facebookId, ...safe } = user as any;
    return safe;
  }
}
