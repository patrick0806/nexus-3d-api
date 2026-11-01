import 'dotenv/config';
import { StandardSchemaValidationPipe, VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test, type TestingModule } from '@nestjs/testing';
import { Pool } from 'pg';
import request from 'supertest';
import type { Test as SuperTestRequest } from 'supertest';
import type { Server } from 'node:http';
import { AppModule } from '../../../src/app.module';
import { OrderCreatedNotificationService } from '../../../src/modules/notifications/contexts/orderCreated/orderCreated.service';
import { HttpExceptionFilter, ValidationExceptionFilter } from '@shared/filters';
import { ValidationException } from '@shared/exceptions';
import {
    FakeShippingProvider,
    ImageProviderService,
    MercadoPagoPaymentProvider,
    SHIPPING_PROVIDER,
} from '@shared/providers';

export const api = (path: string) => `/api/v1${path}`;

async function cleanIntegrationData(pool: Pool): Promise<void> {
    await pool.query(`
        DELETE FROM orders
        WHERE user_id IN (
            SELECT id FROM users WHERE email LIKE 'integration-%@example.com'
        )
    `);
    await pool.query(`
        DELETE FROM sessions
        WHERE user_id IN (
            SELECT id::text FROM users WHERE email LIKE 'integration-%@example.com'
        )
    `);
    await pool.query(`
        DELETE FROM refresh_tokens
        WHERE user_id IN (
            SELECT id::text FROM users WHERE email LIKE 'integration-%@example.com'
        )
    `);
    await pool.query(`
        DELETE FROM email_tokens
        WHERE user_id IN (
            SELECT id::text FROM users WHERE email LIKE 'integration-%@example.com'
        )
    `);
    await pool.query("DELETE FROM products WHERE name LIKE 'Integration %'");
    await pool.query("DELETE FROM categories WHERE name LIKE 'Integration %'");
    await pool.query("DELETE FROM users WHERE email LIKE 'integration-%@example.com'");
}

export type IntegrationContext = {
    app: NestFastifyApplication;
    pool: Pool;
    server: Server;
    email: string;
    sessionCookie: string;
    deletedImageKeys: string[];
    paymentCalls: string[];
};

export async function createIntegrationContext(): Promise<IntegrationContext> {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    await pool.query('SELECT 1');
    await cleanIntegrationData(pool);
    // Keep integration tests local even when dotenv loads the developer's .env.
    delete process.env.SLACK_ORDERS_WEBHOOK_URL;

    const deletedImageKeys: string[] = [];
    const paymentCalls: string[] = [];
    const paymentProvider = {
        createPayment: async ({ orderId }: { orderId: string }) => {
            paymentCalls.push(orderId);
            return { providerPaymentId: `fake_${orderId}`, status: 'PENDING' as const };
        },
    };
    const imageProvider = {
        deleteObject: async (key: string) => {
            deletedImageKeys.push(key);
        },
    };
    const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
    })
        .overrideProvider(ImageProviderService)
        .useValue(imageProvider)
        .overrideProvider(SHIPPING_PROVIDER)
        .useClass(FakeShippingProvider)
        .overrideProvider(MercadoPagoPaymentProvider)
        .useValue(paymentProvider)
        .overrideProvider(OrderCreatedNotificationService)
        .useValue({ handle: async () => undefined })
        .compile();
    const app = moduleFixture.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.setGlobalPrefix('/api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(new StandardSchemaValidationPipe({
        exceptionFactory: (issues) => new ValidationException(issues),
    }));
    app.useGlobalFilters(new ValidationExceptionFilter(), new HttpExceptionFilter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();

    const server = app.getHttpServer();
    const email = `integration-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
    const signUp = await request(server).post(api('/auth/sign-up')).send({
        name: 'Integration Admin',
        email,
        password: 'password123',
    });
    if (signUp.status !== 201) {
        throw new Error(`Could not create integration user: ${signUp.status}`);
    }

    await pool.query('UPDATE users SET role = $1 WHERE email = $2', ['ADMIN', email]);
    const signIn = await request(server).post(api('/auth/sign-in')).send({
        email,
        password: 'password123',
    });
    if (signIn.status !== 200) {
        throw new Error(`Could not authenticate integration user: ${signIn.status}`);
    }

    return {
        app,
        pool,
        server,
        email,
        deletedImageKeys,
        paymentCalls,
        sessionCookie: Array.isArray(signIn.headers['set-cookie'])
            ? signIn.headers['set-cookie'].join('; ')
            : signIn.headers['set-cookie'] ?? '',
    };
}

export function authenticated(builder: SuperTestRequest, sessionCookie: string): SuperTestRequest {
    return builder.set('Cookie', sessionCookie);
}

export async function closeIntegrationContext(
    context: IntegrationContext,
    ids: { productIds?: string[]; categoryIds?: string[] } = {},
): Promise<void> {
    if (!context) return;
    await context.pool.query(
        'DELETE FROM orders WHERE user_id IN (SELECT id FROM users WHERE email = $1)',
        [context.email],
    );
    for (const productId of ids.productIds ?? []) {
        await context.pool.query('DELETE FROM products WHERE id = $1', [productId]);
    }
    for (const categoryId of ids.categoryIds ?? []) {
        await context.pool.query('DELETE FROM categories WHERE id = $1', [categoryId]);
    }
    await context.pool.query(
        'DELETE FROM sessions WHERE user_id IN (SELECT id::text FROM users WHERE email = $1)',
        [context.email],
    );
    await context.pool.query('DELETE FROM users WHERE email = $1', [context.email]);
    await context.app.close();
    await context.pool.end();
}
