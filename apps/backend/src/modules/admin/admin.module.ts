import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { UsersModule } from '../users/users.module';
import { SafetyModule } from '../safety/safety.module';
import { GlobalChatModule } from '../global-chat/global-chat.module';

@Module({
  imports: [UsersModule, SafetyModule, GlobalChatModule],
  controllers: [AdminController],
})
export class AdminModule {}
