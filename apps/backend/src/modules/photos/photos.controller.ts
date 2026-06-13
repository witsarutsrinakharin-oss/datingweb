import {
  Controller, Post, Get, Delete, Patch, Param, Body,
  UseGuards, UseInterceptors, UploadedFile, ParseUUIDPipe, Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { PhotosService } from './photos.service';

@UseGuards(JwtAuthGuard)
@Controller('photos')
export class PhotosController {
  constructor(private photosService: PhotosService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File,
    @Body('isPrivate') isPrivate: string,
  ) {
    const data = await this.photosService.upload(user.id, file, isPrivate === 'true');
    return { success: true, data };
  }

  @Delete(':id')
  async delete(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    await this.photosService.delete(user.id, id);
    return { success: true };
  }

  @Post('requests/:userId')
  async requestPrivate(
    @CurrentUser() user: any,
    @Param('userId', ParseUUIDPipe) targetId: string,
  ) {
    const data = await this.photosService.requestPrivatePhotos(user.id, targetId);
    return { success: true, data };
  }

  @Get('requests/incoming')
  async getIncoming(@CurrentUser() user: any) {
    return { success: true, data: await this.photosService.getIncomingRequests(user.id) };
  }

  @Patch('requests/:id')
  async respond(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body('status') status: 'approved' | 'rejected',
  ) {
    const data = await this.photosService.respondToRequest(id, user.id, status);
    return { success: true, data };
  }
}
