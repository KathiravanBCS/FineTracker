import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

/** Optional label of the device signing in ("Pixel 8", "Chrome on laptop"), shown in sessions. */
export class DeviceDto {
  @ApiPropertyOptional({ example: 'Pixel 8', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  deviceName?: string;
}
