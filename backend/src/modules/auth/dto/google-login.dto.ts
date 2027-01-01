import { DeviceDto } from './device.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class GoogleLoginDto extends DeviceDto {
  @ApiProperty({
    description:
      'The Google ID token (a JWT) from expo-auth-session or the web "Sign in with Google" button',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(4096)
  credential!: string;
}
