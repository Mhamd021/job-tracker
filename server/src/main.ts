import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp, parseOrigins } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  configureApp(app, parseOrigins(process.env.CORS_ORIGINS ?? 'http://localhost:3000'));

  await app.listen(3001);
}
bootstrap();