import { DeviceDto } from './device.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto extends DeviceDto {
  @ApiProperty({
    description: 'Email address or phone number in international format',
    example: 'you@example.com',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  identifier!: string;

  @ApiProperty({ example: 'Life#Tracker2027' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password!: string;
}
