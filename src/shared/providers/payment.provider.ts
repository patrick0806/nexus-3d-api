import { Injectable } from '@nestjs/common';

export interface CreatePaymentInput { orderId: string; amount: string; }
export interface CreatePaymentOutput { providerPaymentId: string; status: 'PENDING' | 'PAID'; }
export interface PaymentProvider { createPayment(input: CreatePaymentInput): Promise<CreatePaymentOutput>; }

@Injectable()
export class FakePaymentProvider implements PaymentProvider {
    async createPayment(input: CreatePaymentInput): Promise<CreatePaymentOutput> {
        return { providerPaymentId: `fake_${input.orderId}`, status: 'PENDING' };
    }
}
