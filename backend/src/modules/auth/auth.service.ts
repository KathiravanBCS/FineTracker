import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AuthProvider } from '../../common/constants/auth-providers';
import { UserRole } from '../../common/constants/user-roles';
import type { AccessTokenPayload } from '../../common/interfaces/authenticated-request';
import { Prisma } from '../../generated/prisma/client';
import {
  serializableTransaction,
  withConflictMapping,
} from '../../common/utils/prisma-errors';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthResponseDto, AuthUserDto } from './dto/auth-response.dto';
import type { ChangePasswordDto } from './dto/change-password.dto';
import type { GoogleLoginDto } from './dto/google-login.dto';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import { GoogleTokenVerifier } from './google-token-verifier';
import { RefreshTokensService } from './refresh-tokens.service';
import type { RefreshTokenDto } from './dto/refresh-token.dto';
import type { ConfigType } from '@nestjs/config';
import { authConfig } from '../../config/auth.config';

const authUserSelect = {
  id: true,
  email: true,
  phoneNumber: true,
  name: true,
  role: true,
  isEmailVerified: true,
  isPhoneVerified: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

type AuthUserRecord = Prisma.UserGetPayload<{ select: typeof authUserSelect }>;

/** The user plus the two flags that decide whether signing in is allowed. */
const sessionUserSelect = {
  ...authUserSelect,
  isActive: true,
  isDeleted: true,
} satisfies Prisma.UserSelect;

const userNameMaxLength = 150;

function toAuthUserDto(user: AuthUserRecord): AuthUserDto {
  return {
    id: user.id,
    email: user.email,
    phoneNumber: user.phoneNumber,
    name: user.name,
    role: user.role,
    emailVerified: user.isEmailVerified,
    phoneVerified: user.isPhoneVerified,
    createdAt: user.createdAt,
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly googleTokenVerifier: GoogleTokenVerifier,
    private readonly refreshTokens: RefreshTokensService,
    @Inject(authConfig.KEY)
    private readonly config: ConfigType<typeof authConfig>,
  ) {}

  /** Creates a USER account with a password. */
  register(dto: RegisterDto): Promise<AuthResponseDto> {
    if (!this.config.allowRegistration) {
      throw new ForbiddenException(
        'New accounts are turned off on this server',
      );
    }

    return this.createAccount(dto, UserRole.User);
  }

  private async createAccount(
    dto: RegisterDto,
    role: UserRole,
  ): Promise<AuthResponseDto> {
    const email = dto.email?.trim().toLowerCase();
    const phoneNumber = dto.phoneNumber;

    if (!email && !phoneNumber) {
      throw new BadRequestException(
        'Provide an email address or a phone number',
      );
    }

    // Soft-deleted users are included on purpose: their email and phone number stay reserved.
    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [
          ...(email ? [{ email }] : []),
          ...(phoneNumber ? [{ phoneNumber }] : []),
        ],
      },
      select: { email: true },
    });

    if (existingUser) {
      throw new ConflictException(
        email && existingUser.email === email
          ? 'An account with this email already exists'
          : 'An account with this phone number already exists',
      );
    }

    const passwordHash = await argon2.hash(dto.password);

    try {
      // The nested create writes the user and its LOCAL authentication in one transaction.
      const user = await this.prisma.user.create({
        data: {
          name: dto.name?.trim() || null,
          email,
          phoneNumber,
          role,
          authentications: {
            create: { provider: AuthProvider.Local, passwordHash },
          },
        },
        select: authUserSelect,
      });

      return this.createSession(toAuthUserDto(user), dto.deviceName);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with these details already exists',
        );
      }
      throw error;
    }
  }

  /** Signs in any account that has a password, whatever its role. */
  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const identifier = dto.identifier.trim();
    const user = await this.prisma.user.findUnique({
      where: identifier.includes('@')
        ? { email: identifier.toLowerCase() }
        : { phoneNumber: identifier },
      select: {
        ...authUserSelect,
        isActive: true,
        isDeleted: true,
        authentications: {
          where: { provider: AuthProvider.Local, isDeleted: false },
          select: { passwordHash: true },
        },
      },
    });
    const passwordHash =
      user && !user.isDeleted
        ? user.authentications[0]?.passwordHash
        : undefined;
    const passwordMatches = passwordHash
      ? await argon2.verify(passwordHash, dto.password)
      : false;

    if (!user || !passwordMatches) {
      throw new UnauthorizedException(
        'Invalid email, phone number or password',
      );
    }

    if (!user.isActive) {
      throw new ForbiddenException('This account has been deactivated');
    }

    return this.createSession(toAuthUserDto(user), dto.deviceName);
  }

  /**
   * Swaps a refresh token for a new access token and a new refresh token. The account must still
   * be active, so deactivating it stops every device at its next refresh.
   */
  async refresh(dto: RefreshTokenDto): Promise<AuthResponseDto> {
    const { userId, next } = await this.refreshTokens.rotate(dto.refreshToken);
    const user = await this.getProfile(userId);

    return this.buildResponse(user, next);
  }

  /** Signs this device out. */
  async logout(dto: RefreshTokenDto): Promise<void> {
    await this.refreshTokens.revoke(dto.refreshToken);
  }

  /**
   * Signs in with a Google account. In order:
   * 1. The Google account is already linked to a user: that user.
   * 2. A user with the same email exists: Google is linked to it (it keeps its password and role).
   * 3. Otherwise a new USER is created (when registration is on), with the email already verified
   *    by Google.
   */
  async loginWithGoogle(dto: GoogleLoginDto): Promise<AuthResponseDto> {
    const profile = await this.googleTokenVerifier.verify(dto.credential);

    const user = await withConflictMapping(
      () =>
        this.prisma.$transaction(async (tx) => {
          const linked = await tx.userAuthentication.findFirst({
            where: {
              provider: AuthProvider.Google,
              providerUserId: profile.subject,
              isDeleted: false,
            },
            select: { user: { select: sessionUserSelect } },
          });

          if (linked) {
            return linked.user;
          }

          // Soft-deleted users are included on purpose: their email stays reserved.
          const existing = await tx.user.findUnique({
            where: { email: profile.email },
            select: {
              ...sessionUserSelect,
              authentications: {
                where: { provider: AuthProvider.Google },
                select: { id: true },
              },
            },
          });

          if (!existing) {
            if (!this.config.allowRegistration) {
              throw new ForbiddenException(
                'New accounts are turned off on this server',
              );
            }

            return tx.user.create({
              data: {
                name: profile.name?.slice(0, userNameMaxLength) ?? null,
                email: profile.email,
                isEmailVerified: true,
                role: UserRole.User,
                authentications: {
                  create: {
                    provider: AuthProvider.Google,
                    providerUserId: profile.subject,
                  },
                },
              },
              select: sessionUserSelect,
            });
          }

          // Checked before linking, so a deleted or deactivated account is never changed.
          this.assertCanSignIn(existing);

          // A user has at most one Google sign-in, and it is not the one that was just used.
          if (existing.authentications.length > 0) {
            throw new ConflictException(
              'This email address is linked to a different Google account',
            );
          }

          return tx.user.update({
            where: { id: existing.id },
            data: {
              // Google has confirmed that the person signing in owns this email address.
              isEmailVerified: true,
              ...(existing.name === null && profile.name
                ? { name: profile.name.slice(0, userNameMaxLength) }
                : {}),
              authentications: {
                create: {
                  provider: AuthProvider.Google,
                  providerUserId: profile.subject,
                  createdById: existing.id,
                },
              },
            },
            select: sessionUserSelect,
          });
        }, serializableTransaction),
      'Could not sign you in with Google. Please try again.',
    );

    this.assertCanSignIn(user);

    return this.createSession(toAuthUserDto(user), dto.deviceName);
  }

  async getProfile(userId: number): Promise<AuthUserDto> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, isActive: true, isDeleted: false },
      select: authUserSelect,
    });

    if (!user) {
      throw new UnauthorizedException();
    }

    return toAuthUserDto(user);
  }

  /**
   * Changes the caller's password and returns a fresh session. Access tokens issued before the
   * change, including the one used for this request, stop working (see JwtAuthGuard), and every
   * other device is signed out.
   */
  async changePassword(
    userId: number,
    dto: ChangePasswordDto,
  ): Promise<AuthResponseDto> {
    const login = await this.prisma.userAuthentication.findFirst({
      where: {
        userId,
        provider: AuthProvider.Local,
        isDeleted: false,
        user: { isActive: true, isDeleted: false },
      },
      select: { id: true, passwordHash: true },
    });
    const currentPasswordMatches = login?.passwordHash
      ? await argon2.verify(login.passwordHash, dto.currentPassword)
      : false;

    // 400 rather than 401 so a typo doesn't sign the user out of the frontend.
    if (!login || !currentPasswordMatches) {
      throw new BadRequestException('Your current password is incorrect');
    }

    if (dto.newPassword === dto.currentPassword) {
      throw new BadRequestException(
        'Choose a new password that is different from the current one',
      );
    }

    const passwordHash = await argon2.hash(dto.newPassword);

    await this.prisma.userAuthentication.update({
      where: { id: login.id },
      data: { passwordHash, updatedAt: new Date(), updatedById: userId },
      select: { id: true },
    });

    await this.refreshTokens.revokeAllForUser(userId);

    return this.createSession(await this.getProfile(userId));
  }

  private assertCanSignIn(user: { isActive: boolean; isDeleted: boolean }) {
    if (user.isDeleted) {
      throw new UnauthorizedException('This account is no longer available');
    }

    if (!user.isActive) {
      throw new ForbiddenException('This account has been deactivated');
    }
  }

  private async createSession(
    user: AuthUserDto,
    deviceName?: string,
  ): Promise<AuthResponseDto> {
    const refresh = await this.refreshTokens.issue(user.id, deviceName);

    return this.buildResponse(user, refresh);
  }

  private async buildResponse(
    user: AuthUserDto,
    refresh: { token: string; expiresAt: Date },
  ): Promise<AuthResponseDto> {
    // JWT subjects are strings, so the numeric id is sent as decimal digits ("1").
    const payload: AccessTokenPayload = {
      sub: String(user.id),
      role: user.role,
    };
    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      accessTokenExpiresIn: this.config.accessTokenTtlSeconds,
      refreshToken: refresh.token,
      refreshTokenExpiresAt: refresh.expiresAt,
      user,
    };
  }
}
