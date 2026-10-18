import { Injectable } from '@nestjs/common';
import { Mailer, type Mailable } from '@nestjs/mail';

type OrderNotificationData = {
  orderNumber: string;
  totalAmount: string;
  trackingCode?: string | null;
};

export class OrderNotificationMail implements Mailable<{
  type: 'created' | 'paid' | 'cancelled' | 'tracking';
  data: OrderNotificationData;
}> {
  render({
    type,
    data,
  }: {
    type: 'created' | 'paid' | 'cancelled' | 'tracking';
    data: OrderNotificationData;
  }) {
    const messages = {
      created: ['Order received', 'order-created'],
      paid: ['Payment confirmed', 'order-paid'],
      cancelled: ['Order cancelled', 'order-cancelled'],
      tracking: ['Order tracking updated', 'order-tracking'],
    } as const;
    const [subject, template] = messages[type];
    return { subject, template, context: data };
  }
}

@Injectable()
export class OrderNotificationMailer {
  constructor(private readonly mailer: Mailer) {}
  send(
    to: string,
    type: 'created' | 'paid' | 'cancelled' | 'tracking',
    data: OrderNotificationData,
  ) {
    return this.mailer.send(OrderNotificationMail, {
      to,
      data: { type, data },
    });
  }
}
