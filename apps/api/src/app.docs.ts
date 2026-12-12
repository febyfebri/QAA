import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import type { Request, Response } from 'express';

export function setupApiDocs(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('QA Automation Management API')
    .setDescription(
      'API untuk mengelola environment QA, test case, dan konfigurasi eksekusi automation.',
    )
    .setVersion('0.1.0')
    .build();

  const document = SwaggerModule.createDocument(app, config);

  app
    .getHttpAdapter()
    .get('/api/openapi.json', (_request: Request, response: Response) => {
      response.json(document);
    });

  app.use(
    '/api/docs',
    apiReference({
      url: '/api/openapi.json',
    }),
  );
}
