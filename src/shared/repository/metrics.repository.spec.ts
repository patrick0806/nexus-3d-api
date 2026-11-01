import { describe, expect, it, vi } from 'vitest';
import { MetricsRepository } from './metrics.repository';

describe('MetricsRepository', () => {
  it('maps aggregate metrics and preserves the requested period', async () => {
    const db = { execute: vi.fn() };
    const repository = new MetricsRepository(db as never);
    db.execute.mockResolvedValueOnce({
      rows: [{ totalRevenue: '100.50', orders: 2 }],
    });
    await expect(repository.revenue(30)).resolves.toEqual({
      days: 30,
      totalRevenue: '100.50',
      orders: 2,
    });
    db.execute.mockResolvedValueOnce({ rows: [{ orders: 4 }] });
    await expect(repository.orders(7)).resolves.toEqual({ days: 7, orders: 4 });
    db.execute.mockResolvedValueOnce({ rows: [{ averageTicket: '50.25' }] });
    await expect(repository.averageTicket(7)).resolves.toEqual({
      days: 7,
      averageTicket: '50.25',
    });
    db.execute.mockResolvedValueOnce({ rows: [{ newCustomers: 3 }] });
    await expect(repository.newCustomers(7)).resolves.toEqual({
      days: 7,
      newCustomers: 3,
    });
  });

  it('calculates conversion and failure rates safely when there are no attempts', async () => {
    const db = {
      execute: vi
        .fn()
        .mockResolvedValueOnce({ rows: [{ attempts: 0, converted: 0 }] })
        .mockResolvedValueOnce({ rows: [{ failed: 0, attempts: 0 }] }),
    };
    const repository = new MetricsRepository(db as never);
    await expect(repository.conversionRate(30)).resolves.toEqual({
      days: 30,
      attempts: 0,
      converted: 0,
      rate: 0,
    });
    await expect(repository.failedPaymentRate(30)).resolves.toEqual({
      days: 30,
      failed: 0,
      attempts: 0,
      rate: 0,
    });
  });

  it('returns pending payments, coupon usage and top aggregates', async () => {
    const db = { execute: vi.fn() };
    const repository = new MetricsRepository(db as never);
    db.execute.mockResolvedValueOnce({ rows: [{}] });
    await expect(repository.pendingPayments(30)).resolves.toEqual({
      days: 30,
      pendingPayments: 0,
    });
    db.execute.mockResolvedValueOnce({ rows: [{ couponsUsed: 2 }] });
    await expect(repository.couponsUsed(30)).resolves.toEqual({
      days: 30,
      couponsUsed: 2,
    });
    db.execute.mockResolvedValueOnce({
      rows: [
        {
          productId: 'p-1',
          productName: 'Product',
          quantity: 4,
          revenue: '80.00',
        },
      ],
    });
    await expect(repository.bestSellingProduct(30)).resolves.toEqual({
      days: 30,
      product: {
        productId: 'p-1',
        productName: 'Product',
        quantity: 4,
        revenue: '80.00',
      },
    });
    db.execute.mockResolvedValueOnce({
      rows: [{ categoryId: 'c-1', categoryName: 'Category', revenue: '80.00' }],
    });
    await expect(repository.topCategoryRevenue(30)).resolves.toEqual({
      days: 30,
      category: {
        categoryId: 'c-1',
        categoryName: 'Category',
        revenue: '80.00',
      },
    });
  });
});
