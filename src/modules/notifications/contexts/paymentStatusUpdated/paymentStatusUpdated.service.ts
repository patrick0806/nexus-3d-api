import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import type { EnviromentVariables } from '@shared/interfaces';
import {
  PAYMENT_STATUS_UPDATED_EVENT,
  PaymentStatusUpdatedEventSchema,
  type PaymentStatusUpdatedEvent,
} from './paymentStatusUpdated.schema';

@Injectable()
export class PaymentStatusUpdatedNotificationService {
  private readonly logger = new Logger(
    PaymentStatusUpdatedNotificationService.name,
  );

  constructor(
    private readonly configService: ConfigService<EnviromentVariables>,
  ) {}

  @OnEvent(PAYMENT_STATUS_UPDATED_EVENT)
  async handle(event: PaymentStatusUpdatedEvent): Promise<void> {
    const webhookUrl = this.configService.get('SLACK_ORDERS_WEBHOOK_URL', {
      infer: true,
    });
    if (!webhookUrl) {
      this.logger.warn('Slack order notifications are disabled');
      return;
    }

    const parsedEvent = PaymentStatusUpdatedEventSchema.safeParse(event);
    if (!parsedEvent.success) {
      this.logger.error('Invalid payment.status.updated event payload');
      return;
    }

    const statusLabel =
      parsedEvent.data.status === 'PAID' ? 'pago' : 'cancelado';
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          text: `Pedido ${parsedEvent.data.orderNumber}: pagamento ${statusLabel}`,
          blocks: [
            {
              type: 'header',
              text: {
                type: 'plain_text',
                text: `Pagamento ${statusLabel}`,
              },
            },
            {
              type: 'section',
              fields: [
                {
                  type: 'mrkdwn',
                  text: `*Pedido:* ${parsedEvent.data.orderNumber}`,
                },
                {
                  type: 'mrkdwn',
                  text: `*Total:* R$ ${parsedEvent.data.totalAmount}`,
                },
                {
                  type: 'mrkdwn',
                  text: `*Status anterior:* ${parsedEvent.data.previousStatus}`,
                },
                {
                  type: 'mrkdwn',
                  text: `*Status atual:* ${parsedEvent.data.status}`,
                },
              ],
            },
          ],
        }),
        signal: AbortSignal.timeout(10_000),
      });

      if (!response.ok) {
        throw new Error(`Slack returned HTTP ${response.status}`);
      }
    } catch (error) {
      this.logger.error(
        `Could not send payment status notification to Slack: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
