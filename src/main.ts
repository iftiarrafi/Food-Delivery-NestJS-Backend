import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors()
  app.setGlobalPrefix('api')
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist:true , forbidNonWhitelisted:true , transform:true
    })
  )

  const PORT = process.env.PORT || ""
  await app.listen(process.env.PORT ?? 3000);
  console.log(`Server is running on PORT : ${PORT}`)
}
await bootstrap();
