import { registerAs } from '@nestjs/config';

export const authConfig = registerAs('auth', () => {
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters');
  }

  return {
    jwtSecret,
    // Short-lived: the app renews it with the refresh token, so a leaked access token is useful
    // only briefly.
    accessTokenTtlSeconds: Number(process.env.JWT_EXPIRES_IN_SECONDS ?? 3600),
    refreshTokenTtlDays: Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 60),
    // A personal app: once your own account exists you can set this to "false" so nobody else
    // can create one.
    allowRegistration: process.env.ALLOW_REGISTRATION !== 'false',
    // "Sign in with Google": the OAuth client ids allowed as the token audience, comma separated.
    // The Expo app has one per platform (web, Android, iOS). Empty turns Google sign-in off.
    googleClientIds: (process.env.GOOGLE_CLIENT_IDS ?? '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean),
  };
});
