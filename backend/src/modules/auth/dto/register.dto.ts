import { DeviceDto } from './device.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto extends DeviceDto {
  @ApiPropertyOptional({ example: 'Your Name', maxLength: 150 })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;

  @ApiPropertyOptional({ example: 'you@example.com', maxLength: 255 })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  @IsOptional()
  @Matches(/^\+[1-9]\d{7,14}$/, {
    message:
      'phoneNumber must be in international format, for example +919876543210',
  })
  phoneNumber?: string;

  @ApiProperty({ minLength: 8, maxLength: 128, example: 'Life#Tracker2027' })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}
