import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from './conversation.entity';
import { Message } from './message.entity';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Conversation) private convRepo: Repository<Conversation>,
    @InjectRepository(Message) private msgRepo: Repository<Message>,
  ) {}

  async getOrCreateConversation(userId: string, targetId: string): Promise<Conversation> {
    const existing = await this.convRepo
      .createQueryBuilder('c')
      .innerJoin('c.participants', 'p1', 'p1.id = :userId', { userId })
      .innerJoin('c.participants', 'p2', 'p2.id = :targetId', { targetId })
      .getOne();

    if (existing) return existing;

    const conv = this.convRepo.create();
    conv.participants = [{ id: userId } as any, { id: targetId } as any];
    return this.convRepo.save(conv);
  }

  async listConversations(userId: string): Promise<Conversation[]> {
    return this.convRepo
      .createQueryBuilder('c')
      .innerJoin('c.participants', 'me', 'me.id = :userId', { userId })
      .leftJoinAndSelect('c.participants', 'p')
      .leftJoinAndSelect('c.messages', 'm')
      .orderBy('c.updatedAt', 'DESC')
      .getMany();
  }

  async getMessages(conversationId: string, userId: string, cursor?: string): Promise<Message[]> {
    const conv = await this.convRepo
      .createQueryBuilder('c')
      .innerJoin('c.participants', 'p', 'p.id = :userId', { userId })
      .where('c.id = :conversationId', { conversationId })
      .getOne();

    if (!conv) throw new ForbiddenException('Not a participant');

    const qb = this.msgRepo
      .createQueryBuilder('m')
      .where('m.conversation_id = :conversationId', { conversationId })
      .orderBy('m.createdAt', 'DESC')
      .take(50);

    if (cursor) {
      qb.andWhere('m.created_at < :cursor', { cursor: new Date(cursor) });
    }

    const msgs = await qb.getMany();
    await this.msgRepo.update(
      msgs.filter((m) => m.senderId !== userId).map((m) => m.id),
      { isRead: true },
    );
    return msgs.reverse();
  }

  async sendMessage(
    conversationId: string,
    senderId: string,
    content?: string,
    imageUrl?: string,
  ): Promise<Message> {
    const conv = await this.convRepo
      .createQueryBuilder('c')
      .innerJoin('c.participants', 'p', 'p.id = :senderId', { senderId })
      .where('c.id = :conversationId', { conversationId })
      .getOne();

    if (!conv) throw new ForbiddenException('Not a participant');

    const msg = this.msgRepo.create({ conversationId, senderId, content, imageUrl });
    const saved = await this.msgRepo.save(msg);
    await this.convRepo.update(conversationId, { updatedAt: new Date() });
    return saved;
  }
}
