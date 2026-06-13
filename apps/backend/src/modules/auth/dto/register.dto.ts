import {
  IsEmail,
  IsString,
  MinLength,
  IsDateString,
  IsIn,
  IsOptional,
} from 'class-validator';

export class RegisterDto {
  @IsString() fullName: string;
  @IsString() nickname: string;
  @IsIn(['male', 'female', 'non_binary', 'other']) gender: string;
  @IsIn(['male', 'female', 'everyone']) interestedIn: string;
  @IsDateString() birthDate: string;
  @IsEmail() email: string;
  @IsString() @MinLength(8) password: string;
}
