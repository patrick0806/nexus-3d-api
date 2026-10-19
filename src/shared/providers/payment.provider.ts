import { BadGatewayException, Injectable } from '@nestjs/common';
import { EnvProviderService } from './envProvider.service';

export type PaymentMethod = 'CARD' | 'PIX' | 'BOLETO';
export interface CreatePaymentInput {
  orderId: string;
  amount: string;
  idempotencyKey: string;
  payerAddress?: {
    zipCode: string;
    street: string;
    number: string;
    neighborhood: string;
    city: string;
    state: string;
  };
  payment: {
    method: PaymentMethod;
    token?: string;
    paymentMethodId?: string;
    installments: number;
    payerEmail: string;
    payerDocument: string;
  };
}
export interface CreatePaymentOutput {
  providerPaymentId: string;
  status: 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' | 'CANCELLED';
  action?: {
    qrCode?: string;
    qrCodeBase64?: string;
    ticketUrl?: string;
  };
}
export interface PaymentProvider {
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentOutput>;
}

@Injectable()
export class FakePaymentProvider implements PaymentProvider {
  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentOutput> {
    return { providerPaymentId: `fake_${input.orderId}`, status: 'PENDING' };
  }
}

export type MercadoPagoPaymentResponse = {
  id?: number;
  transaction_amount?: number;
  status?: string;
  status_detail?: string;
  point_of_interaction?: {
    transaction_data?: {
      qr_code?: string;
      qr_code_base64?: string;
      ticket_url?: string;
    };
  };
};

@Injectable()
export class MercadoPagoPaymentProvider implements PaymentProvider {
  constructor(private readonly envProvider: EnvProviderService) {}

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentOutput> {
    const mercadoPago = this.envProvider.getMercadoPago();
    const paymentMethodId =
      input.payment.paymentMethodId ??
      (input.payment.method === 'PIX' ? 'pix' : 'bolbradesco');
    const document = input.payment.payerDocument.replace(/\D/g, '');
    const payload = {
      transaction_amount: Number(input.amount),
      description: `Pedido ${input.orderId}`,
      external_reference: input.orderId,
      payment_method_id: paymentMethodId,
      installments: input.payment.installments,
      ...(input.payment.token ? { token: input.payment.token } : {}),
      payer: {
        email: input.payment.payerEmail,
        identification: {
          type: document.length > 11 ? 'CNPJ' : 'CPF',
          number: document,
        },
        ...(input.payerAddress
          ? {
              address: {
                zip_code: input.payerAddress.zipCode.replace(/\D/g, ''),
                street_name: input.payerAddress.street,
                street_number: input.payerAddress.number,
                neighborhood: input.payerAddress.neighborhood,
                city: input.payerAddress.city,
                federal_unit: input.payerAddress.state,
              },
            }
          : {}),
      },
    };

    let response: Response;
    try {
      response = await fetch(`${mercadoPago.baseURL}/v1/payments`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${mercadoPago.accessToken}`,
          'Content-Type': 'application/json',
          'X-Idempotency-Key': input.idempotencyKey,
        },
        body: JSON.stringify(payload),
      });
    } catch {
      throw new BadGatewayException('Mercado Pago is unavailable');
    }

    const body = (await response
      .json()
      .catch(() => ({}))) as MercadoPagoPaymentResponse;
    if (!response.ok && !body.id)
      throw new BadGatewayException(
        'Mercado Pago rejected the payment request',
      );

    const transactionData = body.point_of_interaction?.transaction_data;
    return {
      providerPaymentId: String(body.id),
      status: mapMercadoPagoStatus(body.status),
      action: transactionData && {
        qrCode: transactionData.qr_code,
        qrCodeBase64: transactionData.qr_code_base64,
        ticketUrl: transactionData.ticket_url,
      },
    };
  }

  async findPayment(paymentId: string): Promise<MercadoPagoPaymentResponse> {
    const mercadoPago = this.envProvider.getMercadoPago();
    const response = await fetch(
      `${mercadoPago.baseURL}/v1/payments/${paymentId}`,
      {
        headers: { Authorization: `Bearer ${mercadoPago.accessToken}` },
      },
    );
    const body = (await response
      .json()
      .catch(() => ({}))) as MercadoPagoPaymentResponse;
    if (!response.ok || !body.id)
      throw new BadGatewayException(
        'Could not retrieve the Mercado Pago payment',
      );
    return body;
  }
}

export function mapMercadoPagoStatus(
  status = 'pending',
): CreatePaymentOutput['status'] {
  switch (status) {
    case 'approved':
      return 'PAID';
    case 'rejected':
      return 'FAILED';
    case 'cancelled':
      return 'CANCELLED';
    default:
      return 'PROCESSING';
  }
}
