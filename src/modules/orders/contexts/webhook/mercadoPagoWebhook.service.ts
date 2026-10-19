import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  EnvProviderService,
  MercadoPagoPaymentProvider,
  mapMercadoPagoStatus,
} from '@shared/providers';
import { PaymentRepository } from '@shared/repository';

@Injectable()
export class MercadoPagoWebhookService {
  constructor(
    private readonly envProvider: EnvProviderService,
    private readonly paymentProvider: MercadoPagoPaymentProvider,
    private readonly paymentRepository: PaymentRepository,
  ) {}

  async execute(input: {
    signature?: string;
    requestId?: string;
    paymentId?: string;
    type?: string;
  }) {
    this.validateSignature(input);
    if (input.type && input.type !== 'payment') return { received: true };
    if (!input.paymentId) throw new BadRequestException('Missing payment id');

    const payment = await this.paymentRepository.findByProviderPaymentId(
      input.paymentId,
    );
    if (!payment) return { received: true };

    const providerPayment = await this.paymentProvider.findPayment(
      input.paymentId,
    );
    if (String(providerPayment.id) !== payment.providerPaymentId)
      throw new BadRequestException(
        'Payment id does not match the notification',
      );
    if (
      Number(providerPayment.transaction_amount ?? 0) !== Number(payment.amount)
    )
      throw new BadRequestException('Payment amount does not match the order');

    const status = mapMercadoPagoStatus(providerPayment.status);
    await this.paymentRepository.updateFromWebhook(
      payment.id,
      payment.orderId,
      status,
      providerPayment.status_detail,
    );
    return { received: true };
  }

  private validateSignature(input: {
    signature?: string;
    requestId?: string;
    paymentId?: string;
  }) {
    if (!input.signature || !input.requestId || !input.paymentId)
      throw new UnauthorizedException('Invalid Mercado Pago signature');
    const values = new Map(
      input.signature.split(',').map((part) => {
        const [key, ...value] = part.split('=');
        return [key?.trim(), value.join('=').trim()];
      }),
    );
    const timestamp = values.get('ts');
    const receivedHash = values.get('v1');
    if (!timestamp || !receivedHash)
      throw new UnauthorizedException('Invalid Mercado Pago signature');

    const manifest = `id:${input.paymentId};request-id:${input.requestId};ts:${timestamp};`;
    const expectedHash = createHmac(
      'sha256',
      this.envProvider.getMercadoPago().webhookSecret,
    )
      .update(manifest)
      .digest('hex');
    const expected = Buffer.from(expectedHash, 'utf8');
    const received = Buffer.from(receivedHash, 'utf8');
    if (
      expected.length !== received.length ||
      !timingSafeEqual(expected, received)
    )
      throw new UnauthorizedException('Invalid Mercado Pago signature');
  }
}
