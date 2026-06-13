import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  async getMe(@CurrentUser() user: any) {
    return { success: true, data: this.usersService.safeUser(user) };
  }

  @Patch('me')
  async updateMe(@CurrentUser() user: any, @Body() dto: UpdateProfileDto) {
    const updated = await this.usersService.update(user.id, dto);
    return { success: true, data: this.usersService.safeUser(updated) };
  }

  @Get(':id')
  async getUser(@Param('id', ParseUUIDPipe) id: string) {
    const user = await this.usersService.findById(id);
    return { success: true, data: this.usersService.safeUser(user) };
  }

  @Get('me/settings')
  async getSettings(@CurrentUser() user: any) {
    const settings = await this.usersService.getSettings(user.id);
    return { success: true, data: settings };
  }

  @Patch('me/settings')
  async updateSettings(@CurrentUser() user: any, @Body() dto: UpdateSettingsDto) {
    const settings = await this.usersService.updateSettings(user.id, dto);
    return { success: true, data: settings };
  }
}
