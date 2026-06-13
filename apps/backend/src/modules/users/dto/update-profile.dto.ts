import { IsString, IsOptional, IsArray, IsDateString } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional() @IsString() fullName?: string;
  @IsOptional() @IsString() nickname?: string;
  @IsOptional() @IsString() gender?: string;
  @IsOptional() @IsString() interestedIn?: string;
  @IsOptional() @IsDateString() birthDate?: string;
  @IsOptional() @IsString() bio?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) interests?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) languages?: string[];
  @IsOptional() @IsString() city?: string;
}
