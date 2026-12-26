import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import express from 'express';
import { AppModule } from './app.module.js';
import { env } from './config/env.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
    bufferLogs: true,
  });

  // Use Pino logger
  const logger = app.get(Logger);
  app.useLogger(logger);

  // Security headers (SEC-02, TASK-048)
  const isProduction = env.NODE_ENV === 'production';
  app.use(
    helmet({
      hsts: isProduction
        ? { maxAge: 63072000, includeSubDomains: true, preload: true }
        : false,
    }),
  );

  // Parse cookies for session and CSRF handling (SEC-04)
  app.use(cookieParser());

  // Configure explicit JSON and URL-encoded body limits at the HTTP gateway layer
  // Mitigates collection explosion / memory exhaustion DoS (GHSA-mrhx-c7xc-m3w5 / B11 / TASK-010)
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  // ARCH-19: Exact trusted proxy hops
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', env.TRUST_PROXY_HOPS);

  // Prefix all routes with /api (ARCH-01)
  app.setGlobalPrefix('api');

  // DEP-15: Graceful shutdown
  app.enableShutdownHooks();

  const port = env.API_PORT;
  if (process.env.API_LOOPBACK_ONLY === 'true') await app.listen(port, '127.0.0.1');
  else await app.listen(port);
  logger.log(`🚀 CSI GCET API service listening on port ${port} (env: ${env.NODE_ENV})`);
}

bootstrap().catch((err) => {
  console.error('Fatal API bootstrap error:', err);
  process.exit(1);
});
