import { Controller, Get, Post, Body, Param, Query, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { GlobalChatService } from './global-chat.service';

@UseGuards(JwtAuthGuard)
@Controller('global-chat')
export class GlobalChatController {
  constructor(private globalChatService: GlobalChatService) {}

  @Get('channels')
  async getChannels() {
    return { success: true, data: await this.globalChatService.getChannels() };
  }

  @Get('channels/:id/messages')
  async getMessages(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('cursor') cursor?: string,
  ) {
    return { success: true, data: await this.globalChatService.getMessages(id, cursor) };
  }

  @Post('channels/:id/messages')
  async sendMessage(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body('content') content: string,
  ) {
    return { success: true, data: await this.globalChatService.sendMessage(id, user.id, content) };
  }
}
