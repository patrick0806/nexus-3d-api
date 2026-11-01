import { Injectable } from '@nestjs/common';
import { Mailer, type Mailable } from '@nestjs/mail';
import type {
  Order,
  OrderItem,
  Payment,
  ShippingAddressSnapshot,
} from '@config/database/schema';

export type OrderNotificationData = {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  statusLabel: string;
  paymentStatusLabel: string;
  subtotal: string;
  shippingAmount: string;
  discountAmount: string;
  couponCode: string | null;
  shippingMethod: string;
  totalAmount: string;
  paymentMethod: string;
  installments: number;
  items: Array<{
    productName: string;
    variantName: string;
    sku: string;
    quantity: number;
    unitPrice: string;
    total: string;
  }>;
  shippingAddress: ShippingAddressSnapshot;
  trackingCode?: string | null;
};

type OrderNotificationOrder = Pick<
  Order,
  | 'orderNumber'
  | 'status'
  | 'paymentStatus'
  | 'subtotal'
  | 'shippingAmount'
  | 'discountAmount'
  | 'couponCode'
  | 'shippingMethod'
  | 'totalAmount'
  | 'shippingAddressSnapshot'
  | 'trackingCode'
> & {
  items: Array<
    Pick<
      OrderItem,
      | 'productNameSnapshot'
      | 'variantNameSnapshot'
      | 'skuSnapshot'
      | 'quantity'
      | 'unitPrice'
      | 'total'
    >
  >;
  payment?: Pick<Payment, 'method' | 'installments' | 'status'>;
};

const statusLabels: Record<Order['status'], string> = {
  PENDING_PAYMENT: 'Aguardando pagamento',
  PAID: 'Pagamento confirmado',
  CANCELLED: 'Cancelado',
  COMPLETED: 'Concluído',
};

const paymentStatusLabels: Record<Order['paymentStatus'], string> = {
  PENDING: 'Pendente',
  PROCESSING: 'Em processamento',
  PAID: 'Pago',
  FAILED: 'Falhou',
  REFUNDED: 'Estornado',
  CANCELLED: 'Cancelado',
};

const paymentMethodLabels: Record<Payment['method'], string> = {
  CARD: 'Cartão de crédito',
  PIX: 'PIX',
  BOLETO: 'Boleto',
};

export function toOrderNotificationData(
  order: OrderNotificationOrder,
): OrderNotificationData {
  return {
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    statusLabel: statusLabels[order.status],
    paymentStatusLabel: paymentStatusLabels[order.paymentStatus],
    subtotal: formatMoney(order.subtotal),
    shippingAmount: formatMoney(order.shippingAmount),
    discountAmount: formatMoney(order.discountAmount),
    couponCode: order.couponCode,
    shippingMethod: order.shippingMethod,
    totalAmount: formatMoney(order.totalAmount),
    paymentMethod: order.payment
      ? paymentMethodLabels[order.payment.method]
      : 'Não informado',
    installments: order.payment?.installments ?? 1,
    items: order.items.map((item) => ({
      productName: item.productNameSnapshot,
      variantName: item.variantNameSnapshot,
      sku: item.skuSnapshot,
      quantity: item.quantity,
      unitPrice: formatMoney(item.unitPrice),
      total: formatMoney(item.total),
    })),
    shippingAddress: order.shippingAddressSnapshot,
    trackingCode: order.trackingCode,
  };
}

function formatMoney(value: string): string {
  return `R$ ${Number(value).toFixed(2).replace('.', ',')}`;
}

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
