import { describe, expect, it, vi } from 'vitest';
import { PaymentRepository } from './payment.repository';

function chain<T>(result: T) {
  const query = {
    values: vi.fn(),
    set: vi.fn(),
    where: vi.fn(),
    returning: vi.fn().mockResolvedValue(result),
    from: vi.fn(),
  };
  query.values.mockReturnValue(query);
  query.set.mockReturnValue(query);
  query.where.mockReturnValue(query);
  query.from.mockReturnValue(query);
  return query;
}

function selectChain<T>(result: T) {
  const query = { from: vi.fn(), where: vi.fn() };
  query.from.mockReturnValue(query);
  query.where.mockResolvedValue(result);
  return query;
}

function makeRepository() {
  const db = {
    insert: vi.fn(),
    update: vi.fn(),
    select: vi.fn(),
    transaction: vi.fn(),
  };
  return { repository: new PaymentRepository(db as never), db };
}

describe('PaymentRepository', () => {
  it('creates and associates provider payments', async () => {
    const mocks = makeRepository();
    const created = { id: 'payment-1' };
    const insert = chain([created]);
    const update = chain([
      { ...created, providerPaymentId: 'mp-1', status: 'PAID' },
    ]);
    mocks.db.insert.mockReturnValue(insert);
    mocks.db.update.mockReturnValue(update);
    await expect(
      mocks.repository.create({ orderId: 'order-1' } as never),
    ).resolves.toBe(created);
    await expect(
      mocks.repository.updateProviderPayment(
        'payment-1',
        'mp-1',
        'PAID' as never,
      ),
    ).resolves.toMatchObject({ providerPaymentId: 'mp-1', status: 'PAID' });
    expect(update.set).toHaveBeenCalledWith(
      expect.objectContaining({
        providerPaymentId: 'mp-1',
        status: 'PAID',
        updatedAt: expect.any(Date),
      }),
    );
  });

  it('updates an approved webhook atomically and marks the order as paid', async () => {
    const mocks = makeRepository();
    const current = { id: 'payment-1', status: 'PENDING' };
    const txSelect = selectChain([current]);
    const txPaymentUpdate = chain([{ ...current, status: 'PAID' }]);
    const txOrderUpdate = chain([]);
    const tx = {
      select: vi.fn().mockReturnValue(txSelect),
      update: vi
        .fn()
        .mockReturnValueOnce(txPaymentUpdate)
        .mockReturnValueOnce(txOrderUpdate),
    };
    mocks.db.transaction.mockImplementation(
      async (callback: (executor: unknown) => Promise<unknown>) => callback(tx),
    );
    await expect(
      mocks.repository.updateFromWebhook(
        'payment-1',
        'order-1',
        'PAID' as never,
      ),
    ).resolves.toMatchObject({ status: 'PAID' });
    expect(txPaymentUpdate.set).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'PAID', paidAt: expect.any(Date) }),
    );
    expect(txOrderUpdate.set).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'PAID', paymentStatus: 'PAID' }),
    );
  });

  it('does not regress terminal payment states', async () => {
    const mocks = makeRepository();
    const paidTx = {
      select: vi
        .fn()
        .mockReturnValue(selectChain([{ id: 'payment-1', status: 'PAID' }])),
      update: vi.fn(),
    };
    mocks.db.transaction.mockImplementation(
      async (callback: (executor: unknown) => Promise<unknown>) =>
        callback(paidTx),
    );
    await expect(
      mocks.repository.updateFromWebhook(
        'payment-1',
        'order-1',
        'PROCESSING' as never,
      ),
    ).resolves.toMatchObject({ status: 'PAID' });
    expect(paidTx.update).not.toHaveBeenCalled();

    const failedTx = {
      select: vi
        .fn()
        .mockReturnValue(selectChain([{ id: 'payment-1', status: 'FAILED' }])),
      update: vi.fn(),
    };
    mocks.db.transaction.mockImplementation(
      async (callback: (executor: unknown) => Promise<unknown>) =>
        callback(failedTx),
    );
    await expect(
      mocks.repository.updateFromWebhook(
        'payment-1',
        'order-1',
        'PENDING' as never,
      ),
    ).resolves.toMatchObject({ status: 'FAILED' });
    expect(failedTx.update).not.toHaveBeenCalled();
  });

  it('marks payment creation failure and cancels the order in one transaction', async () => {
    const mocks = makeRepository();
    const paymentUpdate = chain([]);
    const orderUpdate = chain([]);
    const tx = {
      update: vi
        .fn()
        .mockReturnValueOnce(paymentUpdate)
        .mockReturnValueOnce(orderUpdate),
    };
    mocks.db.transaction.mockImplementation(
      async (callback: (executor: unknown) => Promise<unknown>) => callback(tx),
    );
    await mocks.repository.markCreationFailed(
      'payment-1',
      'order-1',
      'x'.repeat(1200),
    );
    expect(paymentUpdate.set).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'FAILED',
        failureReason: 'x'.repeat(1000),
      }),
    );
    expect(orderUpdate.set).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'CANCELLED', paymentStatus: 'FAILED' }),
    );
  });
});
