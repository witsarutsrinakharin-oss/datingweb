import { Controller, Get, Patch, Param, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { NotificationsService } from './notifications.service';

@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Get()
  async list(@CurrentUser() user: any) {
    return { success: true, data: await this.notificationsService.list(user.id) };
  }

  @Patch(':id/read')
  async markRead(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    await this.notificationsService.markRead(id, user.id);
    return { success: true };
  }

  @Patch('read-all')
  async markAllRead(@CurrentUser() user: any) {
    await this.notificationsService.markAllRead(user.id);
    return { success: true };
  }
}
