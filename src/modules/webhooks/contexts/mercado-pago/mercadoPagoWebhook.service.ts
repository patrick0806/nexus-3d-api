import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  EnvProviderService,
  MercadoPagoPaymentProvider,
  mapMercadoPagoStatus,
} from '@shared/providers';
import { OrderRepository, PaymentRepository, UsersRepository, WebhookEventRepository } from '@shared/repository';
import { OrderNotificationMailer } from '@shared/mail/orderNotification.mailer';

@Injectable()
export class MercadoPagoWebhookService {
  constructor(
    private readonly envProvider: EnvProviderService,
    private readonly paymentProvider: MercadoPagoPaymentProvider,
    private readonly paymentRepository: PaymentRepository,
    private readonly webhookEventRepository: WebhookEventRepository,
    private readonly orderRepository: OrderRepository,
    private readonly usersRepository: UsersRepository,
    private readonly notificationMailer: OrderNotificationMailer,
  ) {}

  async execute(input: {
    signature?: string;
    requestId?: string;
    paymentId?: string;
    type?: string;
  }) {
    this.validateSignature(input);
    if (!input.requestId || !input.paymentId) throw new BadRequestException('Missing webhook identity');

    const claimed = await this.webhookEventRepository.claim(
      'MERCADO_PAGO',
      input.requestId,
      input.paymentId,
      input.type,
    );
    if (!claimed.claimed) return { received: true, duplicate: true };

    try {
      if (input.type && input.type !== 'payment') {
        await this.webhookEventRepository.markProcessed(claimed.event.id);
        return { received: true };
      }

      const providerPayment = await this.paymentProvider.findPayment(input.paymentId);
      if (String(providerPayment.id) !== input.paymentId)
        throw new BadRequestException('Payment id does not match the notification');

      let payment = await this.paymentRepository.findByProviderPaymentId(input.paymentId);
      if (!payment && providerPayment.external_reference) {
        payment = await this.paymentRepository.findByProviderOrderId(
          providerPayment.external_reference,
        );
      }
      if (!payment) {
        throw new ServiceUnavailableException('Payment is not registered locally yet');
      }

      if (
        payment.providerPaymentId &&
        payment.providerPaymentId !== input.paymentId
      )
        throw new BadRequestException('Payment id does not match the notification');
      if (Number(providerPayment.transaction_amount ?? 0) !== Number(payment.amount))
        throw new BadRequestException('Payment amount does not match the order');

      const status = mapMercadoPagoStatus(providerPayment.status);
      const previousStatus = payment.status;
      if (!payment.providerPaymentId) {
        payment = await this.paymentRepository.updateProviderPayment(
          payment.id,
          input.paymentId,
          status,
        );
      }
      await this.paymentRepository.updateFromWebhook(payment.id, payment.orderId, status, providerPayment.status_detail);
      if (status === 'PAID' && previousStatus !== 'PAID') {
        const order = await this.orderRepository.findById(payment.orderId);
        const user = order ? await this.usersRepository.findById(order.userId) : undefined;
        if (order && user) {
          void this.notificationMailer.send(user.email, 'paid', {
            orderNumber: order.orderNumber,
            totalAmount: order.totalAmount,
          }).catch(() => undefined);
        }
      }
      await this.webhookEventRepository.markProcessed(claimed.event.id);
      return { received: true };
    } catch (error) {
      await this.webhookEventRepository.markFailed(
        claimed.event.id,
        error instanceof Error ? error.message : 'Webhook processing failed',
      );
      throw error;
    }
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

    const timestampSeconds = Number(timestamp);
    if (!Number.isFinite(timestampSeconds) || Math.abs(Date.now() / 1000 - timestampSeconds) > 300)
      throw new UnauthorizedException('Expired Mercado Pago signature');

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
