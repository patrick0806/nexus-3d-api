import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  api,
  authenticated,
  closeIntegrationContext,
  createIntegrationContext,
  type IntegrationContext,
} from './support/test-app';

describe('Auth HTTP integration', () => {
  let context: IntegrationContext;

  beforeAll(async () => {
    context = await createIntegrationContext();
  }, 30_000);

  afterAll(async () => {
    if (context) await closeIntegrationContext(context);
  });

  it('returns 400 for invalid signup data', async () => {
    const response = await request(context.server)
      .post(api('/auth/sign-up'))
      .send({ email: 'invalid' });
    expect(response.status).toBe(400);
  });

  it('returns the authenticated user without the password', async () => {
    const response = await authenticated(
      request(context.server).get(api('/users/me')),
      context.sessionCookie,
    );
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      email: context.email,
      role: 'ADMIN',
    });
    expect(response.body).not.toHaveProperty('password');
  });

  it('signs out and invalidates the session', async () => {
    const signedOut = await authenticated(
      request(context.server).post(api('/auth/sign-out')),
      context.sessionCookie,
    );
    expect(signedOut.status).toBe(204);

    const response = await authenticated(
      request(context.server).get(api('/users/me')),
      context.sessionCookie,
    );
    expect([401, 403]).toContain(response.status);
  });
});
