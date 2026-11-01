import { describe, expect, it, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { QuoteShippingService } from './quote.service';
import type { ShippingProvider } from '@shared/providers';

describe('QuoteShippingService', () => {
  it('builds shipping products from active variants and products', async () => {
    const provider = {
      quote: vi.fn().mockResolvedValue([]),
    } satisfies ShippingProvider;
    const service = new QuoteShippingService(
      provider,
      {
        findById: vi
          .fn()
          .mockResolvedValue({
            sku: 'VARIANT-1',
            status: 'ACTIVE',
            width: '10',
            height: '20',
            length: '30',
            weight: '1',
            price: '49.90',
          }),
      } as never,
      {
        findById: vi
          .fn()
          .mockResolvedValue({
            status: 'ACTIVE',
            width: '10',
            height: '20',
            length: '30',
            weight: '1',
          }),
      } as never,
    );

    await service.execute({
      zipCode: '01001000',
      items: [{ variantId: 'variant-id', quantity: 2 }],
    });
    expect(provider.quote).toHaveBeenCalledWith({
      zipCode: '01001000',
      products: [
        {
          id: 'VARIANT-1',
          width: 10,
          height: 20,
          length: 30,
          weight: 1,
          insurance_value: 49.9,
          quantity: 2,
        },
      ],
    });
  });

  it('rejects inactive or missing variants and products', async () => {
    const provider = { quote: vi.fn() } as never;
    const variantRepository = {
      findById: vi.fn().mockResolvedValue(undefined),
    };
    const productRepository = { findById: vi.fn() };
    const service = new QuoteShippingService(
      provider,
      variantRepository as never,
      productRepository as never,
    );

    await expect(
      service.execute({
        zipCode: '01001000',
        items: [{ variantId: 'missing', quantity: 1 }],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    variantRepository.findById.mockResolvedValue({
      sku: 'SKU-1',
      status: 'ACTIVE',
      productId: 'product-1',
    });
    productRepository.findById.mockResolvedValue({ status: 'ARCHIVED' });
    await expect(
      service.execute({
        zipCode: '01001000',
        items: [{ variantId: 'variant-1', quantity: 1 }],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
