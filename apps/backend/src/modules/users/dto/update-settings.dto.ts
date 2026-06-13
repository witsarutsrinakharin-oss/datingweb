import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpdateSettingsDto {
  @IsOptional() @IsBoolean() shareLocation?: boolean;
  @IsOptional() @IsBoolean() showOnlineStatus?: boolean;
  @IsOptional() @IsBoolean() showDistance?: boolean;
  @IsOptional() @IsBoolean() allowPhotoRequests?: boolean;
  @IsOptional() @IsBoolean() allowDirectMessages?: boolean;
  @IsOptional() @IsString() language?: string;
  @IsOptional() @IsBoolean() notificationsEnabled?: boolean;
}
