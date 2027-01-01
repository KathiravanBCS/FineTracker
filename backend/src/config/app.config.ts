import { registerAs } from '@nestjs/config';

export const appConfig = registerAs('app', () => {
  const corsOrigins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    isProduction: process.env.NODE_ENV === 'production',
    port: Number(process.env.PORT ?? 8050),
    // Render reaches the app from outside, so production listens on every interface. Locally the
    // default is left alone: only this computer can connect.
    host:
      process.env.HOST ||
      (process.env.NODE_ENV === 'production' ? '0.0.0.0' : undefined),
    corsOrigins,
  };
});
