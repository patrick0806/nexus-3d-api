import { describe, expect, it, vi } from 'vitest';
import { WebhookEventRepository } from './webhookEvent.repository';

function makeRepository() {
  const db = {
    insert: vi.fn(),
    select: vi.fn(),
    update: vi.fn(),
  };
  return { repository: new WebhookEventRepository(db as never), db };
}

function chain<T>(result: T) {
  const value = {
    values: vi.fn(),
    onConflictDoNothing: vi.fn(),
    returning: vi.fn().mockResolvedValue(result),
    from: vi.fn(),
    where: vi.fn(),
    set: vi.fn(),
  };
  value.values.mockReturnValue(value);
  value.onConflictDoNothing.mockReturnValue(value);
  value.from.mockReturnValue(value);
  value.where.mockReturnValue(value);
  value.set.mockReturnValue(value);
  return value;
}

describe('WebhookEventRepository', () => {
  it('claims a new event atomically', async () => {
    const mocks = makeRepository();
    const event = { id: 'event-1', status: 'PROCESSING' };
    const insert = chain([event]);
    mocks.db.insert.mockReturnValue(insert);

    await expect(
      mocks.repository.claim('MERCADO_PAGO', 'request-1', 'mp-1', 'payment'),
    ).resolves.toEqual({ claimed: true, event });

    expect(insert.values).toHaveBeenCalledWith({
      provider: 'MERCADO_PAGO',
      eventId: 'request-1',
      paymentId: 'mp-1',
      type: 'payment',
      status: 'PROCESSING',
    });
  });

  it('reclaims a previously failed event for retry', async () => {
    const mocks = makeRepository();
    const existing = { id: 'event-1', status: 'FAILED' };
    const insert = chain([]);
    const select = chain([existing]);
    select.where.mockResolvedValue([existing]);
    const retried = { ...existing, status: 'PROCESSING' };
    const update = chain([retried]);
    mocks.db.insert.mockReturnValue(insert);
    mocks.db.select.mockReturnValue(select);
    mocks.db.update.mockReturnValue(update);

    await expect(
      mocks.repository.claim('MERCADO_PAGO', 'request-1', 'mp-1'),
    ).resolves.toEqual({ claimed: true, event: retried });
    expect(update.set).toHaveBeenCalledWith({
      status: 'PROCESSING',
      error: null,
      receivedAt: expect.any(Date),
      processedAt: null,
    });
  });

  it('does not reclaim a processed event', async () => {
    const mocks = makeRepository();
    const existing = { id: 'event-1', status: 'PROCESSED' };
    mocks.db.insert.mockReturnValue(chain([]));
    const select = chain([existing]);
    select.where.mockResolvedValue([existing]);
    mocks.db.select.mockReturnValue(select);

    await expect(
      mocks.repository.claim('MERCADO_PAGO', 'request-1', 'mp-1'),
    ).resolves.toEqual({ claimed: false, event: existing });
    expect(mocks.db.update).not.toHaveBeenCalled();
  });

  it('marks events as processed or failed', async () => {
    const mocks = makeRepository();
    const update = chain([]);
    mocks.db.update.mockReturnValue(update);

    await mocks.repository.markProcessed('event-1');
    expect(update.set).toHaveBeenNthCalledWith(1, {
      status: 'PROCESSED',
      processedAt: expect.any(Date),
    });

    await mocks.repository.markFailed('event-1', 'provider failed');
    expect(update.set).toHaveBeenNthCalledWith(2, {
      status: 'FAILED',
      error: 'provider failed',
    });
  });
});
