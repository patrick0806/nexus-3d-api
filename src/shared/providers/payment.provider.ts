import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { InjectHttpClient, HttpClient } from '@nestjs/http-client';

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
    issuerId?: number;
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
  external_reference?: string;
  transaction_amount?: number;
  status?: string;
  status_detail?: string;
  message?: string;
  error?: string;
  cause?: Array<{
    code?: string | number;
    description?: string;
  }>;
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
  private readonly logger = new Logger(MercadoPagoPaymentProvider.name);

  constructor(
    @InjectHttpClient('mercado-pago')
    private readonly http: HttpClient,
  ) {}

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentOutput> {
    const payload = this.buildPaymentPayload(input);
    let response: Awaited<
      ReturnType<typeof this.http.post<MercadoPagoPaymentResponse>>
    >;
    try {
      response = await this.http.post<MercadoPagoPaymentResponse>(
        '/v1/payments',
        {
          json: payload,
          headers: { 'X-Idempotency-Key': input.idempotencyKey },
        },
      );
    } catch (error) {
      this.logger.error({
        category: 'payment.mercadopago.request.failed',
        message: 'Mercado Pago request failed',
        orderId: input.orderId,
        providerError: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new BadGatewayException('Mercado Pago is unavailable');
    }

    const body = this.requireSuccessfulPayment(response, input.orderId);
    return this.toPaymentOutput(body);
  }

  async findPayment(paymentId: string): Promise<MercadoPagoPaymentResponse> {
    let response: Awaited<
      ReturnType<typeof this.http.get<MercadoPagoPaymentResponse>>
    >;
    try {
      response = await this.http.get<MercadoPagoPaymentResponse>(
        '/v1/payments/:paymentId',
        { params: { paymentId } },
      );
    } catch (error) {
      this.logger.error('Mercado Pago payment lookup failed', error);
      throw new BadGatewayException('Mercado Pago is unavailable');
    }

    if (!response.ok || !response.data.id) {
      this.logger.error({
        category: 'payment.mercadopago.lookup.rejected',
        message: 'Could not retrieve the Mercado Pago payment',
        status: response.status,
        paymentId,
        providerError: summarizeMercadoPagoError(response.data),
      });
      throw new BadGatewayException(
        'Could not retrieve the Mercado Pago payment',
      );
    }
    return response.data;
  }

  private buildPaymentPayload(input: CreatePaymentInput) {
    const paymentMethodId =
      input.payment.paymentMethodId ??
      (input.payment.method === 'PIX' ? 'pix' : 'bolbradesco');
    const document = input.payment.payerDocument.replace(/\D/g, '');
    return {
      transaction_amount: Number(input.amount),
      description: `Pedido ${input.orderId}`,
      external_reference: input.orderId,
      payment_method_id: paymentMethodId,
      installments: input.payment.installments,
      ...(input.payment.issuerId !== undefined
        ? { issuer_id: input.payment.issuerId }
        : {}),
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
  }

  private requireSuccessfulPayment(
    response: { ok: boolean; status: number; data: MercadoPagoPaymentResponse },
    orderId: string,
  ): MercadoPagoPaymentResponse & { id: number } {
    if (!response.ok || !response.data.id) {
      this.logger.error({
        category: 'payment.mercadopago.request.rejected',
        message: 'Mercado Pago rejected the payment request',
        orderId,
        status: response.status,
        providerError: summarizeMercadoPagoError(response.data),
      });
      throw new BadGatewayException(
        'Mercado Pago rejected the payment request',
      );
    }
    return response.data as MercadoPagoPaymentResponse & { id: number };
  }

  private toPaymentOutput(
    body: MercadoPagoPaymentResponse & { id: number },
  ): CreatePaymentOutput {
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
}

function summarizeMercadoPagoError(
  body: MercadoPagoPaymentResponse,
): Record<string, unknown> {
  return {
    error: body.error,
    message: body.message,
    status: body.status,
    statusDetail: body.status_detail,
    causes: body.cause?.map((cause) => ({
      code: cause.code,
      description: cause.description,
    })),
  };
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
