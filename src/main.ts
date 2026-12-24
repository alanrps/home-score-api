import { NestFactory, Reflector } from '@nestjs/core';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const origins = app
    .get(ConfigService)
    .getOrThrow<string>('FRONTEND_URL')
    .split(',')
    .map((origin) => origin.trim());
  app.enableCors({ origin: origins });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  // Aplica os @Exclude() das entidades (ex.: User.passwordHash) em toda resposta.
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  const port = process.env.PORT ?? 3001;
  await app.listen(port);
}
bootstrap();
