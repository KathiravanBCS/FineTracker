import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { passwordLength } from '../../../common/constants/validation';

export class ChangePasswordDto {
  @ApiProperty({ example: 'Old#Password1' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(passwordLength.max)
  currentPassword!: string;

  @ApiProperty({
    minLength: passwordLength.min,
    maxLength: passwordLength.max,
    example: 'Life#Tracker2027',
  })
  @IsString()
  @MinLength(passwordLength.min)
  @MaxLength(passwordLength.max)
  newPassword!: string;
}
