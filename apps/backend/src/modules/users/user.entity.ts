import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
} from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  passwordHash: string;

  @Column()
  fullName: string;

  @Column()
  nickname: string;

  @Column()
  gender: string;

  @Column()
  interestedIn: string;

  @Column({ type: 'date' })
  birthDate: string;

  @Column({ nullable: true, type: 'text' })
  bio: string;

  @Column({ type: 'text', array: true, default: () => "'{}'", nullable: true })
  interests: string[];

  @Column({ type: 'text', array: true, default: () => "'{}'", nullable: true })
  languages: string[];

  @Column({ nullable: true })
  city: string;

  @Column({ nullable: true })
  avatarUrl: string;

  @Column({ nullable: true })
  coverUrl: string;

  @Column({ default: 'user' })
  role: string;

  @Column({ default: false })
  isOnline: boolean;

  @Column({ nullable: true, type: 'timestamptz' })
  lastActiveAt: Date;

  @Column({ nullable: true })
  googleId: string;

  @Column({ nullable: true })
  facebookId: string;

  @Column({ default: false })
  isSuspended: boolean;

  @Column({ default: false })
  isBanned: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
