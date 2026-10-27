import { InjectDrizzle } from '@nestjs/drizzle';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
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
  CouponRepository,
} from '@shared/repository';
import {
  MercadoPagoPaymentProvider,
  SHIPPING_PROVIDER,
  type ShippingProvider,
} from '@shared/providers';
import { Inject } from '@nestjs/common';
import type { CheckoutDTO } from './checkout.schema';
import {
  OrderNotificationMailer,
  toOrderNotificationData,
} from '@shared/mail/orderNotification.mailer';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  ORDER_CREATED_EVENT,
  type OrderCreatedEvent,
} from '@modules/notifications/contexts/orderCreated/orderCreated.schema';

@Injectable()
export class CheckoutService {
  private readonly logger = new Logger(CheckoutService.name);

  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof dbRelations>,
    private readonly productRepository: ProductRepository,
    private readonly variantRepository: ProductVariantRepository,
    private readonly orderRepository: OrderRepository,
    private readonly paymentRepository: PaymentRepository,
    private readonly couponRepository: CouponRepository,
    @Inject(SHIPPING_PROVIDER)
    private readonly shippingProvider: ShippingProvider,
    private readonly paymentProvider: MercadoPagoPaymentProvider,
    private readonly notificationMailer: OrderNotificationMailer,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(
    userId: string,
    userEmail: string,
    data: CheckoutDTO,
    idempotencyKey: string,
  ) {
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
    const shippingProducts = [] as Array<{
      id: string;
      width: number;
      height: number;
      length: number;
      weight: number;
      insurance_value: number;
      quantity: number;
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
      const listPrice = Number(variant.price);
      const variantDiscount =
        variant.discountType === 'FIXED'
          ? Number(variant.discount || 0)
          : (listPrice * Number(variant.discount || 0)) / 100;
      const unitPrice = Math.max(0, listPrice - variantDiscount);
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
      shippingProducts.push({
        id: variant.sku,
        width: Number(product.width),
        height: Number(product.height),
        length: Number(product.length),
        weight: Number(product.weight),
        insurance_value: unitPrice,
        quantity: requested.quantity,
      });
    }
    const quotes = await this.shippingProvider.quote({
      zipCode: data.shippingAddress.zipCode,
      state: data.shippingAddress.state ?? '',
      products: shippingProducts,
    });
    const shippingQuote = quotes.find(
      (quote) => quote.method === data.shippingMethod,
    );
    if (!shippingQuote)
      throw new BadRequestException('Shipping method is not available');
    const subtotal = money(
      items.reduce((sum, item) => sum + Number(item.total), 0),
    );
    const grossSubtotal = money(
      items.reduce(
        (sum, item) => sum + Number(item.listPrice) * item.quantity,
        0,
      ),
    );
    const variantDiscountAmount = Number(grossSubtotal) - Number(subtotal);
    let coupon;
    let couponDiscount = 0;
    if (data.couponCode) {
      coupon = await this.couponRepository.findValid(data.couponCode, subtotal);
      if (!coupon)
        throw new BadRequestException(
          'Coupon is invalid, expired, inactive, or unavailable',
        );
      couponDiscount =
        coupon.discountType === 'FIXED'
          ? Math.min(Number(subtotal), Number(coupon.discountValue))
          : Math.min(
              Number(subtotal),
              (Number(subtotal) * Number(coupon.discountValue)) / 100,
            );
    }
    const discountAmount = money(variantDiscountAmount + couponDiscount);
    const totalAmount = money(
      Number(subtotal) - couponDiscount + Number(shippingQuote.amount),
    );

    const created = await this.db.transaction(async (tx) => {
      if (coupon) {
        const validCoupon = await this.couponRepository.findValid(
          coupon.code,
          subtotal,
          tx,
        );
        if (
          !validCoupon ||
          !(await this.couponRepository.incrementUsage(validCoupon.id, tx))
        )
          throw new BadRequestException('Coupon is no longer available');
      }
      const order = await this.orderRepository.create(
        {
          orderNumber: `ORD-${Date.now()}-${Math.floor(Math.random() * 10000)
            .toString()
            .padStart(4, '0')}`,
          userId,
          subtotal,
          discountAmount,
          couponCode: coupon?.code ?? null,
          couponDiscountAmount: money(couponDiscount),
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

    let providerPayment;
    try {
      providerPayment = await this.paymentProvider.createPayment({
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
    } catch (error) {
      this.logger.error({
        category: 'order.creation.payment.failed',
        message: 'Order payment creation failed',
        orderId: created.order.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      await this.paymentRepository.markCreationFailed(
        created.payment.id,
        created.order.id,
        error instanceof Error
          ? error.message
          : 'Payment provider request failed',
      );
      throw error;
    }
    let payment;
    try {
      payment = await this.paymentRepository.updateProviderPayment(
        created.payment.id,
        providerPayment.providerPaymentId,
        providerPayment.status,
      );
    } catch (error) {
      // The provider accepted the payment. Retry the local association once;
      // the webhook remains the final recovery path if the database is down.
      try {
        payment = await this.paymentRepository.updateProviderPayment(
          created.payment.id,
          providerPayment.providerPaymentId,
          providerPayment.status,
        );
      } catch {
        throw error;
      }
    }
    void this.notificationMailer
      .send(userEmail, 'created', {
        ...toOrderNotificationData({
          ...created.order,
          items: items.map((item) => ({
            productNameSnapshot: item.productName,
            variantNameSnapshot: item.variantName,
            skuSnapshot: item.sku,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.total,
          })),
          payment,
        }),
      })
      .catch(() => undefined);
    const orderCreatedEvent: OrderCreatedEvent = {
      orderId: created.order.id,
      orderNumber: created.order.orderNumber,
      totalAmount,
      paymentMethod: data.payment.method,
      customerEmail: userEmail,
    };
    void this.eventEmitter
      .emitAsync(ORDER_CREATED_EVENT, orderCreatedEvent)
      .catch(() => undefined);
    this.logger.log({
      category: 'order.creation.succeeded',
      message: 'Order created successfully',
      orderId: created.order.id,
      orderNumber: created.order.orderNumber,
      paymentStatus: payment.status,
    });
    return { ...created.order, payment, paymentAction: providerPayment.action };
  }
}

function money(value: number): string {
  return value.toFixed(2);
}
