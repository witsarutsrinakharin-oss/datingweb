import { Controller, Post, Delete, Body, Param, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { SafetyService } from './safety.service';

@UseGuards(JwtAuthGuard)
@Controller()
export class SafetyController {
  constructor(private safetyService: SafetyService) {}

  @Post('blocks/:userId')
  async block(@CurrentUser() user: any, @Param('userId', ParseUUIDPipe) targetId: string) {
    await this.safetyService.block(user.id, targetId);
    return { success: true };
  }

  @Delete('blocks/:userId')
  async unblock(@CurrentUser() user: any, @Param('userId', ParseUUIDPipe) targetId: string) {
    await this.safetyService.unblock(user.id, targetId);
    return { success: true };
  }

  @Post('reports')
  async report(
    @CurrentUser() user: any,
    @Body() body: { reportedId: string; reason: string; description?: string },
  ) {
    const data = await this.safetyService.report(
      user.id, body.reportedId, body.reason, body.description,
    );
    return { success: true, data };
  }
}
