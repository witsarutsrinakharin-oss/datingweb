import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import Redis from 'ioredis';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { REDIS_CLIENT } from '../../shared/redis/redis.module';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private config: ConfigService,
    @Inject(REDIS_CLIENT) private redis: Redis,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.usersService.create({
      ...dto,
      passwordHash,
    });

    return this.generateTokens(user);
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || !user.passwordHash) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    if (user.isBanned) throw new UnauthorizedException('Account has been banned');
    if (user.isSuspended) throw new UnauthorizedException('Account is suspended');

    return this.generateTokens(user);
  }

  async refreshTokens(refreshToken: string) {
    let payload: any;
    try {
      payload = this.jwtService.verify(refreshToken, {
        secret: this.config.get('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const stored = await this.redis.get(`refresh:${payload.sub}`);
    if (stored !== refreshToken) throw new UnauthorizedException('Refresh token revoked');

    const user = await this.usersService.findById(payload.sub);
    return this.generateTokens(user);
  }

  async logout(userId: string) {
    await this.redis.del(`refresh:${userId}`);
  }

  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) return;

    const token = uuidv4();
    await this.redis.set(`reset:${token}`, user.id, 'EX', 3600);
    // TODO: send email with reset link containing token
    return token;
  }

  async resetPassword(token: string, newPassword: string) {
    const userId = await this.redis.get(`reset:${token}`);
    if (!userId) throw new BadRequestException('Invalid or expired reset token');

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await this.usersService.update(userId, { passwordHash });
    await this.redis.del(`reset:${token}`);
  }

  async handleOAuthUser(profile: {
    googleId?: string;
    facebookId?: string;
    email?: string;
    fullName?: string;
    avatarUrl?: string;
  }) {
    let user: any;

    if (profile.googleId) {
      user = await this.usersService.findByGoogleId(profile.googleId);
    } else if (profile.facebookId) {
      user = await this.usersService.findByFacebookId(profile.facebookId);
    }

    if (!user && profile.email) {
      user = await this.usersService.findByEmail(profile.email);
      if (user && profile.googleId) {
        user = await this.usersService.update(user.id, { googleId: profile.googleId });
      } else if (user && profile.facebookId) {
        user = await this.usersService.update(user.id, { facebookId: profile.facebookId });
      }
    }

    if (!user) {
      user = await this.usersService.create({
        ...profile,
        fullName: profile.fullName || 'User',
        nickname: profile.fullName?.split(' ')[0] || 'User',
        gender: 'other',
        interestedIn: 'everyone',
        birthDate: '1990-01-01',
        email: profile.email || `oauth_${uuidv4()}@connectnear.local`,
      });
    }

    return this.generateTokens(user);
  }

  private async generateTokens(user: any) {
    const payload = { sub: user.id, email: user.email };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get('JWT_SECRET'),
      expiresIn: this.config.get('JWT_EXPIRES_IN', '15m'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.config.get('JWT_REFRESH_SECRET'),
      expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '7d'),
    });

    await this.redis.set(`refresh:${user.id}`, refreshToken, 'EX', 7 * 24 * 3600);

    return {
      accessToken,
      refreshToken,
      user: this.usersService.safeUser(user),
    };
  }
}
