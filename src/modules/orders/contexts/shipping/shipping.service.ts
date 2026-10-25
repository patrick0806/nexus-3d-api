import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderRepository, ProductRepository } from '@shared/repository';
import { MelhorEnvioShippingProvider } from '@shared/providers';
import type { ShippingQuoteSnapshot } from '@config/database/schema';

@Injectable()
export class ShippingService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly productRepository: ProductRepository,
    private readonly shippingProvider: MelhorEnvioShippingProvider,
  ) { }

  async createCart(orderNumber: string) {
    const order = await this.orderRepository.findByOrderNumber(orderNumber);
    if (!order) throw new NotFoundException('Order not found');
    if (order.melhorEnvioOrderId) return order;
    const claimed = await this.orderRepository.claimMelhorEnvioCart(order.id);
    if (!claimed) {
      const current = await this.orderRepository.findByOrderNumber(orderNumber);
      if (current?.melhorEnvioOrderId) return current;
      throw new BadRequestException('The Melhor Envio cart is already being created');
    }
    if (order.paymentStatus !== 'PAID') {
      throw new BadRequestException('The order must be paid before creating the shipment');
    }

    const address = order.shippingAddressSnapshot;
    const products = await Promise.all(order.items.map(async (item) => {
      const product = await this.productRepository.findById(item.productId);
      if (!product) throw new BadRequestException(`Product ${item.productId} not found`);
      return {
        id: item.skuSnapshot,
        name: item.productNameSnapshot,
        width: Number(product.width),
        height: Number(product.height),
        length: Number(product.length),
        weight: Number(product.weight),
        insurance_value: Number(item.unitPrice),
        quantity: item.quantity,
      };
    }));

    const quotes = await this.shippingProvider.quote({
      zipCode: address.zipCode,
      state: address.state,
      products,
    });
    const selected = quotes.find((quote) => quote.method === order.shippingMethod) as
      | (ShippingQuoteSnapshot & { providerServiceId?: number })
      | undefined;
    if (!selected?.providerServiceId || !selected.packages?.length) {
      throw new BadRequestException(
        'The order does not have a Melhor Envio quote with service and package data',
      );
    }

    const volumes = selected.packages.map((item) => {
      const dimensions = item.dimensions ?? item;
      if (
        dimensions.height === undefined ||
        dimensions.width === undefined ||
        dimensions.length === undefined
      ) {
        throw new BadRequestException('The Melhor Envio quote has incomplete package dimensions');
      }
      return {
        height: Number(dimensions.height),
        width: Number(dimensions.width),
        length: Number(dimensions.length),
        weight: Number(item.weight),
      };
    });

    let response;
    try {
      response = await this.shippingProvider.createCart({
        service: selected.providerServiceId,
        from: this.shippingProvider.sender(),
        to: {
          name: order.user.name,
          email: order.user.email,
          ...(order.user.cpf ? { document: order.user.cpf.replace(/\D/g, '') } : {}),
          address: address.street,
          number: address.number,
          complement: address.complement ?? '',
          district: address.neighborhood,
          city: address.city,
          state_abbr: address.state,
          postal_code: address.zipCode.replace(/\D/g, ''),
          country_id: 'BR',
        },
        products: products.map((item) => ({
          name: item.name,
          quantity: String(item.quantity),
          unitary_value: String(item.insurance_value),
        })),
        volumes,
        options: {
          platform: 'Geeknizado',
          insurance_value: products.reduce(
            (total, item) => total + item.insurance_value * item.quantity,
            0,
          ),
          tags: [{ tag: order.orderNumber, url: null }],
          receipt: false,
          own_hand: false,
        },
      });
    } catch (error) {
      await this.orderRepository.markMelhorEnvioError(order.id);
      throw error;
    }

    const saved = await this.orderRepository.updateMelhorEnvioData(order.id, {
      orderId: response.id!,
      status: response.status,
      response,
    });
    return { order: saved, melhorEnvio: response };
  }

  async sync(orderNumber: string) {
    const order = await this.orderRepository.findByOrderNumber(orderNumber);
    if (!order) throw new NotFoundException('Order not found');
    if (!order.melhorEnvioOrderId) {
      throw new BadRequestException('The order has no Melhor Envio shipment');
    }
    const response = await this.shippingProvider.getShipment(order.melhorEnvioOrderId);
    const saved = await this.orderRepository.updateMelhorEnvioData(order.id, {
      orderId: order.melhorEnvioOrderId,
      status: typeof response.status === 'string' ? response.status : undefined,
      trackingCode: typeof response.tracking === 'string' ? response.tracking : null,
      response,
    });
    return { order: saved, melhorEnvio: response };
  }
}
