import { Injectable } from '@nestjs/common';

export interface ShippingAddressInput {
  zipCode: string;
  state: string;
}
export interface ShippingQuote {
  method: string;
  amount: string;
  estimatedDays: number;
  destinationZipCode: string;
}
export interface ShippingProvider {
  quote(address: ShippingAddressInput): Promise<ShippingQuote[]>;
}

@Injectable()
export class FakeShippingProvider implements ShippingProvider {
  async quote(address: ShippingAddressInput): Promise<ShippingQuote[]> {
    const zipCode = address.zipCode.replace(/\D/g, '');
    return [
      {
        method: 'STANDARD',
        amount: address.state.toUpperCase() === 'SP' ? '15.00' : '25.00',
        estimatedDays: 7,
        destinationZipCode: zipCode,
      },
    ];
  }
}
