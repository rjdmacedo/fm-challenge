import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip unknown fields.
      transform: true, // Transform payloads to DTO instances.
      forbidNonWhitelisted: true, // Reject extra properties.
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
