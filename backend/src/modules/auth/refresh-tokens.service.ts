import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';
import { authConfig } from '../../config/auth.config';
import { PrismaService } from '../../prisma/prisma.service';

export interface IssuedRefreshToken {
  token: string;
  expiresAt: Date;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Refresh tokens keep a device signed in for weeks while access tokens stay short-lived.
 *
 * - Only the SHA-256 hash is stored, so a database leak does not leak usable tokens.
 * - Every use rotates the token: the old one is revoked and the device gets a new one.
 * - A revoked token used again means someone kept a copy: every token of that user is revoked,
 *   which signs out all devices (the owner signs in again; the thief cannot).
 */
@Injectable()
export class RefreshTokensService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(authConfig.KEY)
    private readonly config: ConfigType<typeof authConfig>,
  ) {}

  async issue(
    userId: number,
    deviceName?: string | null,
  ): Promise<IssuedRefreshToken & { id: number }> {
    const token = randomBytes(48).toString('base64url');
    const expiresAt = new Date(
      Date.now() + this.config.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
    );
    const row = await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: hashToken(token),
        deviceName: deviceName?.trim() || null,
        expiresAt,
      },
      select: { id: true },
    });

    return { id: row.id, token, expiresAt };
  }

  /** Checks a refresh token, revokes it and returns the user id plus a replacement token. */
  async rotate(
    token: string,
  ): Promise<{ userId: number; next: IssuedRefreshToken }> {
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(token) },
      select: {
        id: true,
        userId: true,
        deviceName: true,
        expiresAt: true,
        revokedAt: true,
      },
    });

    if (!existing) {
      throw new UnauthorizedException('Please sign in again');
    }

    if (existing.revokedAt) {
      await this.revokeAllForUser(existing.userId);
      throw new UnauthorizedException('Please sign in again');
    }

    if (existing.expiresAt <= new Date()) {
      throw new UnauthorizedException('Your sign-in has expired');
    }

    const next = await this.issue(existing.userId, existing.deviceName);
    // Only the first of two racing refreshes wins; the loser is treated as reuse.
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: existing.id, revokedAt: null },
      data: {
        revokedAt: new Date(),
        lastUsedAt: new Date(),
        replacedById: next.id,
      },
    });

    if (count === 0) {
      await this.revokeAllForUser(existing.userId);
      throw new UnauthorizedException('Please sign in again');
    }

    return {
      userId: existing.userId,
      next: { token: next.token, expiresAt: next.expiresAt },
    };
  }

  /** Signs one device out. Unknown or already revoked tokens are ignored. */
  async revoke(token: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllForUser(userId: number): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
