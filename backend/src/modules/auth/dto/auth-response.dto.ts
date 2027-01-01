import { ApiProperty } from '@nestjs/swagger';

export class AuthUserDto {
  @ApiProperty({ type: 'integer', example: 1 })
  id!: number;

  @ApiProperty({ type: String, nullable: true })
  email!: string | null;

  @ApiProperty({ type: String, nullable: true })
  phoneNumber!: string | null;

  @ApiProperty({ type: String, nullable: true })
  name!: string | null;

  @ApiProperty({ example: 'USER' })
  role!: string;

  @ApiProperty()
  emailVerified!: boolean;

  @ApiProperty()
  phoneVerified!: boolean;

  @ApiProperty()
  createdAt!: Date;
}

export class AuthResponseDto {
  @ApiProperty({ description: 'Send as `Authorization: Bearer <token>`' })
  accessToken!: string;

  @ApiProperty({ description: 'Seconds until the access token expires' })
  accessTokenExpiresIn!: number;

  @ApiProperty({
    description:
      'Long-lived token for POST /api/auth/refresh. Store it securely on the device; it is shown only once.',
  })
  refreshToken!: string;

  @ApiProperty()
  refreshTokenExpiresAt!: Date;

  @ApiProperty({ type: AuthUserDto })
  user!: AuthUserDto;
}
