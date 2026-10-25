import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import type { EnviromentVariables } from '@shared/interfaces';
import {
  ORDER_CREATED_EVENT,
  OrderCreatedEventSchema,
  type OrderCreatedEvent,
} from './orderCreated.schema';

@Injectable()
export class OrderCreatedNotificationService {
  private readonly logger = new Logger(OrderCreatedNotificationService.name);

  constructor(
    private readonly configService: ConfigService<EnviromentVariables>,
  ) {}

  @OnEvent(ORDER_CREATED_EVENT)
  async handle(event: OrderCreatedEvent): Promise<void> {
    const webhookUrl = this.configService.get('SLACK_ORDERS_WEBHOOK_URL', {
      infer: true,
    });
    if (!webhookUrl) {
      this.logger.warn('Slack order notifications are disabled');
      return;
    }

    const parsedEvent = OrderCreatedEventSchema.safeParse(event);
    if (!parsedEvent.success) {
      this.logger.error('Invalid order.created event payload');
      return;
    }

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          text: `Novo pedido ${parsedEvent.data.orderNumber} recebido`,
          blocks: [
            {
              type: 'header',
              text: {
                type: 'plain_text',
                text: 'Novo pedido recebido',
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
                  text: `*Pagamento:* ${parsedEvent.data.paymentMethod}`,
                },
                {
                  type: 'mrkdwn',
                  text: `*Cliente:* ${parsedEvent.data.customerEmail}`,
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
        `Could not send order notification to Slack: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
