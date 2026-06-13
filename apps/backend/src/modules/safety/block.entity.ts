import { Entity, ManyToOne, JoinColumn, Column, CreateDateColumn, PrimaryColumn } from 'typeorm';
import { User } from '../users/user.entity';

@Entity('blocks')
export class Block {
  @PrimaryColumn({ name: 'blocker_id' })
  blockerId: string;

  @PrimaryColumn({ name: 'blocked_id' })
  blockedId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'blocker_id' })
  blocker: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'blocked_id' })
  blocked: User;

  @CreateDateColumn()
  createdAt: Date;
}
