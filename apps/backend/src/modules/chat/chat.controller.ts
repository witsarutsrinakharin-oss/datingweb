import { Controller, Get, Post, Body, Param, Query, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { ChatService } from './chat.service';

@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ChatController {
  constructor(private chatService: ChatService) {}

  @Get()
  async list(@CurrentUser() user: any) {
    const data = await this.chatService.listConversations(user.id);
    return { success: true, data };
  }

  @Post()
  async create(@CurrentUser() user: any, @Body('targetId') targetId: string) {
    const data = await this.chatService.getOrCreateConversation(user.id, targetId);
    return { success: true, data };
  }

  @Get(':id/messages')
  async getMessages(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Query('cursor') cursor?: string,
  ) {
    const data = await this.chatService.getMessages(id, user.id, cursor);
    return { success: true, data };
  }

  @Post(':id/messages')
  async sendMessage(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body() body: { content?: string; imageUrl?: string },
  ) {
    const data = await this.chatService.sendMessage(id, user.id, body.content, body.imageUrl);
    return { success: true, data };
  }
}
