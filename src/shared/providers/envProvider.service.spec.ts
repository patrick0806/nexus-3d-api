import { describe, expect, it, vi } from 'vitest';
import { EnvProviderService } from './envProvider.service';

describe('EnvProviderService', () => {
  it('groups environment configuration by responsibility', () => {
    const values: Record<string, unknown> = {
      DATABASE_HOST: 'localhost',
      DATABASE_PORT: 5432,
      DATABASE_USER: 'user',
      DATABASE_PASSWORD: 'password',
      DATABASE_NAME: 'api',
      JWT_SECRET: 'secret',
      JWT_EXPIRATION: '15m',
      REFRESH_TOKEN_EXPIRATION: '7d',
      NODE_ENV: 'test',
      PORT: 3000,
      APP_URL: 'http://localhost:3000',
      AWS_REGION: 'sa-east-1',
      AWS_ACCESS_KEY_ID: 'access',
      AWS_SECRET_ACCESS_KEY: 'secret-key',
      AWS_S3_BUCKET: 'bucket',
      AWS_S3_PUBLIC_BASE_URL: 'https://cdn.example.com/',
      AWS_S3_PRESIGNED_URL_EXPIRES_SECONDS: 600,
      MERCADO_PAGO_ACCESS_TOKEN: 'token',
      MERCADO_PAGO_PUBLIC_KEY: 'public',
      MERCADO_PAGO_WEBHOOK_SECRET: 'webhook',
      MERCADO_PAGO_BASE_URL: 'https://api.example.com',
    };
    const config = { get: vi.fn((key: string) => values[key]) };

    const provider = new EnvProviderService(config as never);

    expect(provider.getDatabaseVariables()).toEqual({
      dbHost: 'localhost',
      dbPort: 5432,
      dbUser: 'user',
      dbPassword: 'password',
      dbName: 'api',
    });
    expect(provider.getJwtVariables()).toEqual({
      jwtSecret: 'secret',
      jwtExpiration: '15m',
      refreshTokenExpiration: '7d',
    });
    expect(provider.getEnv()).toBe('test');
    expect(provider.getPort()).toBe(3000);
    expect(provider.getAppUrl()).toBe('http://localhost:3000');
    expect(provider.getS3()).toEqual({
      region: 'sa-east-1',
      accessKey: 'access',
      secretKey: 'secret-key',
      buket: 'bucket',
      publicUrl: 'https://cdn.example.com/',
      presignedUrlTtl: 600,
    });
    expect(provider.getMercadoPago()).toEqual({
      accessToken: 'token',
      publicKey: 'public',
      webhookSecret: 'webhook',
      baseURL: 'https://api.example.com',
    });
  });
});
