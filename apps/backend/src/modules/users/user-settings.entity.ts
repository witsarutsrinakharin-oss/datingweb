import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('user_settings')
export class UserSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ default: false })
  shareLocation: boolean;

  @Column({ default: true })
  showOnlineStatus: boolean;

  @Column({ default: true })
  showDistance: boolean;

  @Column({ default: true })
  allowPhotoRequests: boolean;

  @Column({ default: true })
  allowDirectMessages: boolean;

  @Column({ default: 'en' })
  language: string;

  @Column({ default: true })
  notificationsEnabled: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
