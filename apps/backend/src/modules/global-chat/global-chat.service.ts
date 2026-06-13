import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GlobalChatChannel } from './global-chat-channel.entity';
import { GlobalChatMessage } from './global-chat-message.entity';

const DEFAULT_CHANNELS = [
  { name: 'general', description: 'General conversation' },
  { name: 'dating', description: 'Dating & relationships' },
  { name: 'friendship', description: 'Looking for friends' },
  { name: 'travel', description: 'Travel & adventures' },
  { name: 'gaming', description: 'Games & entertainment' },
];

@Injectable()
export class GlobalChatService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(GlobalChatChannel) private channelRepo: Repository<GlobalChatChannel>,
    @InjectRepository(GlobalChatMessage) private msgRepo: Repository<GlobalChatMessage>,
  ) {}

  async onApplicationBootstrap() {
    for (const ch of DEFAULT_CHANNELS) {
      const exists = await this.channelRepo.findOne({ where: { name: ch.name } });
      if (!exists) await this.channelRepo.save(this.channelRepo.create(ch));
    }
  }

  async getChannels(): Promise<GlobalChatChannel[]> {
    return this.channelRepo.find();
  }

  async getMessages(channelId: string, cursor?: string): Promise<GlobalChatMessage[]> {
    const qb = this.msgRepo
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.sender', 'sender')
      .where('m.channel_id = :channelId', { channelId })
      .orderBy('m.createdAt', 'DESC')
      .take(50);

    if (cursor) {
      qb.andWhere('m.created_at < :cursor', { cursor: new Date(cursor) });
    }

    const msgs = await qb.getMany();
    return msgs.reverse();
  }

  async sendMessage(channelId: string, senderId: string, content: string): Promise<GlobalChatMessage> {
    const msg = this.msgRepo.create({ channelId, senderId, content });
    return this.msgRepo.save(msg);
  }

  async deleteMessage(messageId: string): Promise<void> {
    await this.msgRepo.delete(messageId);
  }
}
