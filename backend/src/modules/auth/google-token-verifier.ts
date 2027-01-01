import {
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import { authConfig } from '../../config/auth.config';

/** What we trust from a Google account once its ID token has been verified. */
export interface GoogleProfile {
  /** Google's permanent id of the account. The email can change; this never does. */
  subject: string;
  /** Lower-case, and confirmed by Google to belong to the account. */
  email: string;
  name: string | null;
}

/**
 * Checks a Google ID token: signed by Google, issued for one of OUR client ids (the Expo app has
 * one per platform), and not expired. Never trust a token, or an email address, that skipped this check.
 */
@Injectable()
export class GoogleTokenVerifier {
  private readonly logger = new Logger(GoogleTokenVerifier.name);
  private readonly client = new OAuth2Client();

  constructor(
    @Inject(authConfig.KEY)
    private readonly config: ConfigType<typeof authConfig>,
  ) {}

  async verify(credential: string): Promise<GoogleProfile> {
    const clientIds = this.config.googleClientIds;

    if (clientIds.length === 0) {
      throw new ServiceUnavailableException(
        'Google sign-in is not set up on this server',
      );
    }

    let payload;

    try {
      const ticket = await this.client.verifyIdToken({
        idToken: credential,
        audience: clientIds,
      });
      payload = ticket.getPayload();
    } catch (error) {
      this.logger.warn(
        `Google ID token rejected: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new UnauthorizedException(
        'Google sign-in failed. Please try again.',
      );
    }

    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      throw new UnauthorizedException(
        'Your Google account has no verified email address',
      );
    }

    return {
      subject: payload.sub,
      email: payload.email.trim().toLowerCase(),
      name: payload.name?.trim() || null,
    };
  }
}
