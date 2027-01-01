import { ValidationPipe } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { appConfig } from './config/app.config';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    // Render puts a proxy in front of the app: trust it for the visitor's address (rate limits).
    new FastifyAdapter({ trustProxy: true, bodyLimit: 5 * 1024 * 1024 }),
    { bufferLogs: true },
  );
  const config = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);

  app.useLogger(app.get(Logger));
  app.setGlobalPrefix('api', { exclude: ['health'] });
  // The default for Fastify is GET, HEAD and POST only, which makes browsers block PATCH and DELETE.
  // The phone app sends no Origin header and is not affected by CORS.
  app.enableCors({
    origin: config.corsOrigins,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.enableShutdownHooks();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('FineTracker API')
    .setDescription(
      [
        'Personal Life OS backend: tasks, habits and expenses, with offline sync for the phone app.',
        '',
        'To call protected endpoints, sign in with `POST /api/auth/login` (or register), copy `accessToken` from the response, click **Authorize** and paste it. Renew it with `POST /api/auth/refresh`.',
        '',
        'Errors are returned as `{ statusCode, message, error }`, where `message` is a list for validation errors.',
      ].join('\n'),
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addTag(
      'Auth',
      'Registration, sign-in, refresh tokens and the current user',
    )
    .addTag('Tasks', 'To-dos with due dates and priorities')
    .addTag('Habits', 'Habits and their daily check-ins')
    .addTag('Expenses', 'Spending with categories and monthly totals')
    .addTag('Sync', 'Two-way sync of the phone app’s offline copy')
    .addTag('Voice', 'Speech or a sentence to entries, with Groq')
    .addTag('Health', 'Service status')
    .build();
  SwaggerModule.setup(
    'api/docs',
    app,
    () => SwaggerModule.createDocument(app, swaggerConfig),
    {
      customSiteTitle: 'FineTracker API docs',
      swaggerOptions: { persistAuthorization: true },
    },
  );

  await (config.host
    ? app.listen(config.port, config.host)
    : app.listen(config.port));
}

void bootstrap();
