import { describe, expect, it, vi } from 'vitest';
import { QuoteShippingService } from '@modules/orders/contexts/quoteShipping/quoteShipping.service';
import { FakeShippingProvider } from '@shared/providers';

describe('OrdersService', () => {
    it('quotes shipping from the destination only', async () => {
        const service = new QuoteShippingService(new FakeShippingProvider());

        await expect(service.execute({ zipCode: '01001-000', state: 'sp' })).resolves.toEqual([
            expect.objectContaining({ method: 'STANDARD', amount: '15.00', destinationZipCode: '01001000' }),
        ]);
    });

    it('delegates the shipping quote to the provider', async () => {
        const provider = { quote: vi.fn().mockResolvedValue([]) };
        const service = new QuoteShippingService(provider as never);
        await service.execute({ zipCode: '01001000', state: 'SP' });
        expect(provider.quote).toHaveBeenCalledWith({ zipCode: '01001000', state: 'SP' });
    });
});
