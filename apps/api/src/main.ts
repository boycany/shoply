import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  // On SIGTERM (a new version replaces this one): stop taking requests, finish those already here,
  // then close the database connection. Without it Node.js stops at once, and in a container,
  // where it is process 1, not at all.
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
