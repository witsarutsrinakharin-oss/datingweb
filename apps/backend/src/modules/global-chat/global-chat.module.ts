import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GlobalChatChannel } from './global-chat-channel.entity';
import { GlobalChatMessage } from './global-chat-message.entity';
import { GlobalChatService } from './global-chat.service';
import { GlobalChatController } from './global-chat.controller';

@Module({
  imports: [TypeOrmModule.forFeature([GlobalChatChannel, GlobalChatMessage])],
  providers: [GlobalChatService],
  controllers: [GlobalChatController],
  exports: [GlobalChatService],
})
export class GlobalChatModule {}
