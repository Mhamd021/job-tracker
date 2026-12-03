import { INestApplication } from '@nestjs/common';

export function parseOrigins(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

export function configureApp(app: INestApplication, corsOrigins: string[]) {
  app.enableCors({ origin: corsOrigins, credentials: true });
  app.enableShutdownHooks();
}