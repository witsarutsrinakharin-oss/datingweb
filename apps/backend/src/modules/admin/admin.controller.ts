import {
  Controller, Get, Patch, Delete, Param, Body, UseGuards, ParseUUIDPipe, Query,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { RolesGuard } from '../../shared/guards/roles.guard';
import { Roles } from '../../shared/decorators/roles.decorator';
import { UsersService } from '../users/users.service';
import { SafetyService } from '../safety/safety.service';
import { GlobalChatService } from '../global-chat/global-chat.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(
    private usersService: UsersService,
    private safetyService: SafetyService,
    private globalChatService: GlobalChatService,
  ) {}

  @Patch('users/:id/suspend')
  async suspend(@Param('id', ParseUUIDPipe) id: string) {
    await this.usersService.update(id, { isSuspended: true });
    return { success: true };
  }

  @Patch('users/:id/ban')
  async ban(@Param('id', ParseUUIDPipe) id: string) {
    await this.usersService.update(id, { isBanned: true });
    return { success: true };
  }

  @Patch('users/:id/unban')
  async unban(@Param('id', ParseUUIDPipe) id: string) {
    await this.usersService.update(id, { isBanned: false, isSuspended: false });
    return { success: true };
  }

  @Get('reports')
  async getReports(@Query('status') status?: string) {
    return { success: true, data: await this.safetyService.listReports(status) };
  }

  @Patch('reports/:id')
  async updateReport(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status') status: string,
  ) {
    await this.safetyService.updateReportStatus(id, status);
    return { success: true };
  }

  @Delete('messages/:id')
  async deleteMessage(@Param('id', ParseUUIDPipe) id: string) {
    await this.globalChatService.deleteMessage(id);
    return { success: true };
  }
}
