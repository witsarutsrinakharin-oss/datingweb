import { Controller, Post, Delete, Get, Body, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { LocationService } from './location.service';
import { IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

class UpsertLocationDto {
  @IsNumber() @Min(-90) @Max(90) lat: number;
  @IsNumber() @Min(-180) @Max(180) lng: number;
}

@UseGuards(JwtAuthGuard)
@Controller('location')
export class LocationController {
  constructor(private locationService: LocationService) {}

  @Post()
  async upsert(@CurrentUser() user: any, @Body() dto: UpsertLocationDto) {
    await this.locationService.upsert(user.id, dto.lat, dto.lng);
    return { success: true };
  }

  @Delete()
  async remove(@CurrentUser() user: any) {
    await this.locationService.remove(user.id);
    return { success: true };
  }

  @Get('nearby')
  async nearby(
    @CurrentUser() user: any,
    @Query('radius') radius = '10',
    @Query('gender') gender?: string,
    @Query('min_age') minAge?: string,
    @Query('max_age') maxAge?: string,
    @Query('online_only') onlineOnly?: string,
  ) {
    const results = await this.locationService.findNearby(user.id, Number(radius), {
      gender,
      minAge: minAge ? Number(minAge) : undefined,
      maxAge: maxAge ? Number(maxAge) : undefined,
      onlineOnly: onlineOnly === 'true',
    });
    return { success: true, data: results };
  }
}
