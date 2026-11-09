import z from 'zod';

export enum EnviromentStage {
  DEVELOPMENT = 'dev',
  PRODUCTION = 'prod',
  TEST = 'test',
  HML = 'hml',
}

export interface EnviromentVariables {
  NODE_ENV: EnviromentStage;
  PORT: number;
  JWT_SECRET: string;
  JWT_EXPIRATION: string;
  REFRESH_TOKEN_EXPIRATION: string;
  MFA_ENCRYPTION_KEY: string;
  DATABASE_URL: string;
  DATABASE_HOST: string;
  DATABASE_PORT: number;
  DATABASE_USER: string;
  DATABASE_PASSWORD: string;
  DATABASE_NAME: string;
  RESEND_API_KEY: string;
  MAIL_FROM: string;
  APP_URL: string;
  SENTRY_DSN?: string;
  SENTRY_ENVIRONMENT?: string;
  SENTRY_RELEASE?: string;
  BETTER_STACK_SOURCE_TOKEN?: string;
  BETTER_STACK_INGESTING_HOST?: string;
  SLACK_ORDERS_WEBHOOK_URL?: string;
  AWS_REGION: string;
  AWS_ACCESS_KEY_ID: string;
  AWS_SECRET_ACCESS_KEY: string;
  AWS_S3_BUCKET: string;
  AWS_S3_PUBLIC_BASE_URL: string;
  AWS_S3_PRESIGNED_URL_EXPIRES_SECONDS: number;
  MERCADO_PAGO_PUBLIC_KEY: string;
  MERCADO_PAGO_ACCESS_TOKEN: string;
  MERCADO_PAGO_WEBHOOK_SECRET: string;
  MERCADO_PAGO_BASE_URL: string;
  MELHOR_ENVIO_CLIENT_ID?: string;
  MELHOR_ENVIO_CLIENT_SECRET?: string;
  MELHOR_ENVIO_REDIRECT_URI?: string;
  MELHOR_ENVIO_BASE_URL?: string;
  MELHOR_ENVIO_USER_AGENT?: string;
  MELHOR_ENVIO_ORIGIN_POSTAL_CODE?: string;
  MELHOR_ENVIO_SENDER_NAME?: string;
  MELHOR_ENVIO_SENDER_EMAIL?: string;
  MELHOR_ENVIO_SENDER_PHONE?: string;
  MELHOR_ENVIO_SENDER_ADDRESS?: string;
  MELHOR_ENVIO_SENDER_NUMBER?: string;
  MELHOR_ENVIO_SENDER_DISTRICT?: string;
  MELHOR_ENVIO_SENDER_CITY?: string;
  MELHOR_ENVIO_SENDER_STATE?: string;
  MELHOR_ENVIO_SENDER_DOCUMENT?: string;
  MELHOR_ENVIO_SENDER_STATE_REGISTER?: string;
}

export const EnviromentSchema = z.object({
  NODE_ENV: z.enum([
    EnviromentStage.DEVELOPMENT,
    EnviromentStage.PRODUCTION,
    EnviromentStage.HML,
    EnviromentStage.TEST,
  ]),
  PORT: z.coerce.number().default(3005),
  JWT_SECRET: z.string().min(6).max(100),
  JWT_EXPIRATION: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRATION: z.string().default('7d'),
  MFA_ENCRYPTION_KEY: z.string().min(32),
  DATABASE_URL: z.string().min(10).max(400),
  DATABASE_HOST: z.string().min(2).max(100),
  DATABASE_PORT: z.coerce.number().min(1).max(65535).default(5432),
  DATABASE_USER: z.string().min(2).max(400),
  DATABASE_PASSWORD: z.string().min(6).max(400),
  DATABASE_NAME: z.string().min(2).max(400),
  RESEND_API_KEY: z.string().min(10).max(400),
  MAIL_FROM: z.string().min(3).max(255),
  AWS_REGION: z.string().default('15m'),
  AWS_ACCESS_KEY_ID: z.string().nonempty(),
  AWS_SECRET_ACCESS_KEY: z.string().nonempty(),
  AWS_S3_BUCKET: z.string().nonempty(),
  AWS_S3_PUBLIC_BASE_URL: z.url(),
  AWS_S3_PRESIGNED_URL_EXPIRES_SECONDS: z.coerce
    .number()
    .min(1)
    .max(65535)
    .default(300),
  MERCADO_PAGO_PUBLIC_KEY: z.string().nonempty(),
  MERCADO_PAGO_ACCESS_TOKEN: z.string().nonempty(),
  MERCADO_PAGO_WEBHOOK_SECRET: z.string().nonempty(),
  MERCADO_PAGO_BASE_URL: z.string().nonempty(),
  MELHOR_ENVIO_CLIENT_ID: z.string().nonempty().optional(),
  MELHOR_ENVIO_CLIENT_SECRET: z.string().nonempty().optional(),
  MELHOR_ENVIO_REDIRECT_URI: z.url().optional(),
  MELHOR_ENVIO_BASE_URL: z.url().default('https://sandbox.melhorenvio.com.br'),
  MELHOR_ENVIO_USER_AGENT: z.string().default('Geeknizado (contato técnico)'),
  MELHOR_ENVIO_ORIGIN_POSTAL_CODE: z
    .string()
    .regex(/^\d{8}$/)
    .optional(),
  MELHOR_ENVIO_SENDER_NAME: z.string().optional(),
  MELHOR_ENVIO_SENDER_EMAIL: z.email().optional(),
  MELHOR_ENVIO_SENDER_PHONE: z.string().optional(),
  MELHOR_ENVIO_SENDER_ADDRESS: z.string().optional(),
  MELHOR_ENVIO_SENDER_NUMBER: z.string().optional(),
  MELHOR_ENVIO_SENDER_DISTRICT: z.string().optional(),
  MELHOR_ENVIO_SENDER_CITY: z.string().optional(),
  MELHOR_ENVIO_SENDER_STATE: z.string().length(2).optional(),
  MELHOR_ENVIO_SENDER_DOCUMENT: z.string().optional(),
  MELHOR_ENVIO_SENDER_STATE_REGISTER: z.string().optional(),
  APP_URL: z.url(),
  SENTRY_DSN: z.url().optional(),
  SENTRY_ENVIRONMENT: z.string().optional(),
  SENTRY_RELEASE: z.string().optional(),
  BETTER_STACK_SOURCE_TOKEN: z.string().optional(),
  BETTER_STACK_INGESTING_HOST: z.url().optional(),
  SLACK_ORDERS_WEBHOOK_URL: z.url().optional(),
});
