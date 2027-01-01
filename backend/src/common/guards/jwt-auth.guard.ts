import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthProvider } from '../constants/auth-providers';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  AccessTokenPayload,
  AuthenticatedRequest,
  AuthenticatedUser,
} from '../interfaces/authenticated-request';
import { parseEntityId } from '../utils/entity-id';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException();
    }

    request.user = await this.authenticate(token);

    return true;
  }

  /**
   * Checks an access token and returns the account it belongs to, or throws 401. Used for every
   * request, and again by the live stream while it stays open, so a token that expires, a
   * password change, a deactivated account or a changed role ends the stream as it would end a
   * request.
   */
  async authenticate(token: string): Promise<AuthenticatedUser> {
    let payload: AccessTokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token);
    } catch {
      throw new UnauthorizedException();
    }

    // The subject must be exactly a positive decimal user id ("1"). Tokens issued before the
    // numeric-id migration carry a UUID subject and are rejected here, as is a missing or numeric
    // (non-string) subject, before anything reaches the database. Prisma ignores undefined
    // filters, so an unparsed subject must never reach the query.
    const userId = parseEntityId(payload.sub);

    if (userId === null) {
      throw new UnauthorizedException();
    }

    // A valid token is not enough: the account must still be active and not soft-deleted,
    // and the role comes from the database so role changes apply immediately.
    const user = await this.prisma.user.findFirst({
      where: { id: userId, isActive: true, isDeleted: false },
      select: {
        id: true,
        role: true,
        authentications: {
          where: { provider: AuthProvider.Local, isDeleted: false },
          select: { updatedAt: true },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException();
    }

    // The password sign-in record changes when the password is changed or reset. Tokens issued
    // before that moment are revoked (compared in whole seconds, the precision of `iat`).
    const passwordChangedAt = user.authentications[0]?.updatedAt;
    const issuedAt = typeof payload.iat === 'number' ? payload.iat : 0;

    if (
      passwordChangedAt &&
      issuedAt < Math.floor(passwordChangedAt.getTime() / 1000)
    ) {
      throw new UnauthorizedException();
    }

    return { id: user.id, role: user.role };
  }
}
