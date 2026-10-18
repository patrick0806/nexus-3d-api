import { Injectable } from '@nestjs/common';
import { FakeShippingProvider } from '@shared/providers';
import type { QuoteShippingDTO } from './quoteShipping.schema';

@Injectable()
export class QuoteShippingService {
    constructor(private readonly shippingProvider: FakeShippingProvider) {}

    execute({ zipCode, state }: QuoteShippingDTO) {
        return this.shippingProvider.quote({ zipCode, state: state ?? '' });
    }
}
