import { Injectable } from '@nestjs/common';

export type PaymentMethod = 'CARD' | 'PIX';
export interface CreatePaymentInput {
    orderId: string;
    amount: string;
    payment: {
        method: PaymentMethod;
        token?: string;
        paymentMethodId?: string;
        installments: number;
        payerEmail: string;
        payerDocument: string
    };
}
export interface CreatePaymentOutput { providerPaymentId: string; status: 'PENDING' | 'PAID'; }
export interface PaymentProvider { createPayment(input: CreatePaymentInput): Promise<CreatePaymentOutput>; }

@Injectable()
export class FakePaymentProvider implements PaymentProvider {
    async createPayment(input: CreatePaymentInput): Promise<CreatePaymentOutput> {
        return { providerPaymentId: `fake_${input.orderId}`, status: 'PENDING' };
    }
}
