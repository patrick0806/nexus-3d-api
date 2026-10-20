import { InjectDrizzle } from '@nestjs/drizzle';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  orders,
  orderItems,
  payments,
  type ShippingAddressSnapshot,
} from '@config/database/schema';
import type { dbRelations } from '@config/database/schema/relations';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  ProductRepository,
  ProductVariantRepository,
  OrderRepository,
  PaymentRepository,
} from '@shared/repository';
import {
  MercadoPagoPaymentProvider,
  FakeShippingProvider,
} from '@shared/providers';
import type { CheckoutDTO } from './checkout.schema';
import { OrderNotificationMailer } from '@shared/mail/orderNotification.mailer';

@Injectable()
export class CheckoutService {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof dbRelations>,
    private readonly productRepository: ProductRepository,
    private readonly variantRepository: ProductVariantRepository,
    private readonly orderRepository: OrderRepository,
    private readonly paymentRepository: PaymentRepository,
    private readonly shippingProvider: FakeShippingProvider,
    private readonly paymentProvider: MercadoPagoPaymentProvider,
    private readonly notificationMailer: OrderNotificationMailer,
  ) { }

  async execute(
    userId: string,
    userEmail: string,
    data: CheckoutDTO,
    idempotencyKey: string,
  ) {
    const quotes = await this.shippingProvider.quote({
      zipCode: data.shippingAddress.zipCode,
      state: data.shippingAddress.state ?? '',
    });
    const shippingQuote = quotes.find(
      (quote) => quote.method === data.shippingMethod,
    );
    if (!shippingQuote)
      throw new BadRequestException('Shipping method is not available');

    const items = [] as Array<{
      variantId: string;
      productId: string;
      productName: string;
      variantName: string;
      sku: string;
      listPrice: string;
      unitPrice: string;
      quantity: number;
      total: string;
    }>;
    for (const requested of data.items) {
      const variant = await this.variantRepository.findById(
        requested.variantId,
      );
      if (!variant || variant.status !== 'ACTIVE')
        throw new NotFoundException(
          `Variant with id: ${requested.variantId} not found`,
        );
      const product = await this.productRepository.findById(variant.productId);
      if (!product || product.status !== 'ACTIVE')
        throw new ConflictException(
          'One or more selected products are unavailable',
        );
      const unitPrice =
        Number(variant.price) * (1 - Number(variant.discount || 0) / 100);
      items.push({
        variantId: variant.id,
        productId: product.id,
        productName: product.name,
        variantName: variant.name,
        sku: variant.sku,
        listPrice: money(Number(variant.price)),
        unitPrice: money(unitPrice),
        quantity: requested.quantity,
        total: money(unitPrice * requested.quantity),
      });
    }
    const subtotal = money(
      items.reduce((sum, item) => sum + Number(item.total), 0),
    );
    const grossSubtotal = money(
      items.reduce(
        (sum, item) => sum + Number(item.listPrice) * item.quantity,
        0,
      ),
    );
    const discountAmount = money(Number(grossSubtotal) - Number(subtotal));
    const totalAmount = money(Number(subtotal) + Number(shippingQuote.amount));

    const created = await this.db.transaction(async (tx) => {
      const order = await this.orderRepository.create(
        {
          orderNumber: `ORD-${Date.now()}-${Math.floor(Math.random() * 10000)
            .toString()
            .padStart(4, '0')}`,
          userId,
          subtotal,
          discountAmount,
          shippingAmount: shippingQuote.amount,
          totalAmount,
          shippingMethod: shippingQuote.method,
          shippingAddressSnapshot:
            data.shippingAddress as ShippingAddressSnapshot,
          shippingQuoteSnapshot: shippingQuote,
          idempotencyKey,
        },
        tx,
      );
      for (const item of items)
        await this.orderRepository.createItem(
          {
            orderId: order.id,
            productId: item.productId,
            variantId: item.variantId,
            productNameSnapshot: item.productName,
            variantNameSnapshot: item.variantName,
            skuSnapshot: item.sku,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            total: item.total,
          },
          tx,
        );
      const payment = await this.paymentRepository.create(
        {
          orderId: order.id,
          provider: 'MERCADO_PAGO',
          method: data.payment.method,
          installments: data.payment.installments,
          amount: totalAmount,
        },
        tx,
      );
      return { order, payment };
    });

    const providerPayment = await this.paymentProvider.createPayment({
      orderId: created.order.id,
      amount: totalAmount,
      idempotencyKey,
      payerAddress: {
        zipCode: data.shippingAddress.zipCode,
        street: data.shippingAddress.street,
        number: data.shippingAddress.number,
        neighborhood: data.shippingAddress.neighborhood,
        city: data.shippingAddress.city,
        state: data.shippingAddress.state,
      },
      payment: data.payment,
    });
    const payment = await this.paymentRepository.updateProviderPayment(
      created.payment.id,
      providerPayment.providerPaymentId,
      providerPayment.status,
    );
    void this.notificationMailer
      .send(userEmail, 'created', {
        orderNumber: created.order.orderNumber,
        totalAmount,
      })
      .catch(() => undefined);
    return { ...created.order, payment, paymentAction: providerPayment.action };
  }
}

function money(value: number): string {
  return value.toFixed(2);
}
