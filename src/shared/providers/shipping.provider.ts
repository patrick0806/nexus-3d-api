import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDrizzle } from '@nestjs/drizzle';
import { InjectHttpClient, HttpClient } from '@nestjs/http-client';
import { and, eq, gt } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { dbRelations } from '@config/database/schema/relations';
import { melhorEnvioTokens } from '@config/database/schema';
import type { EnviromentVariables } from '@shared/interfaces';
import type { MelhorEnvioPackage } from '@config/database/schema';

export interface ShippingAddressInput {
  zipCode: string;
  state?: string;
  originPostalCode?: string;
  products?: MelhorEnvioProduct[];
  options?: { receipt?: boolean; own_hand?: boolean };
  services?: string;
}

export interface MelhorEnvioProduct {
  id: string;
  width: number;
  height: number;
  length: number;
  weight: number;
  insurance_value: number;
  quantity: number;
}

export interface MelhorEnvioVolume {
  width: number;
  height: number;
  length: number;
  weight: number;
  insurance: number;
}
export interface ShippingQuote {
  method: string;
  amount: string;
  estimatedDays: number;
  destinationZipCode: string;
  providerServiceId?: number;
  packages?: MelhorEnvioPackage[];
}
export interface ShippingProvider {
  quote(address: ShippingAddressInput): Promise<ShippingQuote[]>;
}

export const SHIPPING_PROVIDER = Symbol('SHIPPING_PROVIDER');

type MelhorEnvioTokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
};

type MelhorEnvioQuote = {
  id?: number | string;
  service?: number;
  name?: string;
  price?: number | string;
  custom_price?: number | string;
  delivery_time?: number;
  custom_delivery_time?: number;
  packages?: MelhorEnvioPackage[];
};

export type CreateMelhorEnvioCartInput = {
  service: number;
  from: Record<string, unknown>;
  to: Record<string, unknown>;
  products: Array<Record<string, unknown>>;
  volumes: Array<Record<string, unknown>>;
  options: Record<string, unknown>;
};

type MelhorEnvioCartResponse = {
  id?: string;
  status?: string;
  [key: string]: unknown;
};

@Injectable()
export class MelhorEnvioShippingProvider implements ShippingProvider {
  private readonly logger = new Logger(MelhorEnvioShippingProvider.name);
  private refreshPromise?: Promise<string>;
  private readonly pendingStates = new Map<string, number>();

  constructor(
    @InjectHttpClient('melhor-envio') private readonly http: HttpClient,
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof dbRelations>,
    private readonly config: ConfigService<EnviromentVariables>,
  ) {}

  getAuthorizationUrl(): string {
    const clientId = this.required('MELHOR_ENVIO_CLIENT_ID');
    const redirectUri = this.required('MELHOR_ENVIO_REDIRECT_URI');
    const state = crypto.randomUUID();
    this.pendingStates.set(state, Date.now() + 10 * 60_000);
    return this.buildAuthorizationUrl(clientId, redirectUri, state);
  }

  async authorize(code: string, state?: string): Promise<void> {
    if (state) this.validateAuthorizationState(state);
    await this.exchangeAuthorizationCode(code);
    this.logger.log('Melhor Envio OAuth authorization succeeded');
  }

  async quote(address: ShippingAddressInput): Promise<ShippingQuote[]> {
    const payload = this.quotePayload(address);
    let token = await this.accessToken();
    let response = await this.calculate(token, payload);
    if (response.status === 401) {
      this.logger.warn('Melhor Envio access token rejected; refreshing token');
      token = await this.refreshAccessToken(true);
      response = await this.calculate(token, payload);
    }
    if (!response.ok || !Array.isArray(response.data)) {
      this.logger.error({
        category: 'shipping.melhor_envio.quote.failed',
        message: 'Melhor Envio shipping quote failed',
        status: response.status,
      });
      throw new BadGatewayException('Melhor Envio rejected the shipping quote');
    }
    this.logger.log({
      category: 'shipping.melhor_envio.quote.succeeded',
      message: 'Melhor Envio shipping quote succeeded',
      services: response.data.length,
    });
    return this.mapQuotes(response.data, address.zipCode);
  }

  async createCart(input: CreateMelhorEnvioCartInput) {
    const response = await this.requestWithToken((token) =>
      this.http.post<MelhorEnvioCartResponse>('/api/v2/me/cart', {
        json: input,
        headers: { Authorization: `Bearer ${token}` },
      }),
    );
    if (!response.ok || !response.data.id) {
      this.logger.error({
        category: 'shipping.melhor_envio.cart.failed',
        message: 'Melhor Envio cart creation failed',
        status: response.status,
        response: response.data,
        request: {
          service: input.service,
          productsCount: input.products.length,
          volumesCount: input.volumes.length,
          hasSenderDocument: Boolean(input.from.document),
          hasSenderCompanyDocument: Boolean(input.from.company_document),
          hasRecipientDocument: Boolean(input.to.document),
          hasRecipientPhone: Boolean(input.to.phone),
        },
      });
      throw new BadGatewayException('Melhor Envio rejected the cart creation');
    }
    this.logger.log({
      category: 'shipping.melhor_envio.cart.succeeded',
      message: 'Melhor Envio cart item created',
    });
    return response.data;
  }

  async getShipment(orderId: string) {
    const response = await this.requestWithToken((token) =>
      this.http.get<Record<string, unknown>>(`/api/v2/me/orders/${orderId}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    );
    if (!response.ok) {
      this.logger.error({
        category: 'shipping.melhor_envio.shipment.failed',
        message: 'Melhor Envio shipment synchronization failed',
        orderId,
        status: response.status,
      });
      throw new BadGatewayException(
        'Could not synchronize Melhor Envio shipment',
      );
    }
    return response.data;
  }

  sender() {
    const value = (key: keyof EnviromentVariables) => this.configValue(key);
    const senderDocument = String(
      value('MELHOR_ENVIO_SENDER_DOCUMENT'),
    ).replace(/\D/g, '');
    if (senderDocument.length !== 11 && senderDocument.length !== 14) {
      throw new BadGatewayException(
        'MELHOR_ENVIO_SENDER_DOCUMENT must contain 11 digits (CPF) or 14 digits (CNPJ)',
      );
    }

    const sender = {
      name: value('MELHOR_ENVIO_SENDER_NAME'),
      email: value('MELHOR_ENVIO_SENDER_EMAIL'),
      phone: value('MELHOR_ENVIO_SENDER_PHONE'),
      address: value('MELHOR_ENVIO_SENDER_ADDRESS'),
      number: value('MELHOR_ENVIO_SENDER_NUMBER'),
      district: value('MELHOR_ENVIO_SENDER_DISTRICT'),
      city: value('MELHOR_ENVIO_SENDER_CITY'),
      state_abbr: value('MELHOR_ENVIO_SENDER_STATE'),
      postal_code: value('MELHOR_ENVIO_ORIGIN_POSTAL_CODE'),
      ...(senderDocument.length === 11
        ? { document: senderDocument }
        : { company_document: senderDocument }),
      state_register:
        this.config.get('MELHOR_ENVIO_SENDER_STATE_REGISTER', {
          infer: true,
        }) ?? '',
    };
    return sender;
  }

  private async calculate(token: string, payload: object) {
    return this.http.post<MelhorEnvioQuote[]>('/api/v2/me/shipment/calculate', {
      json: payload,
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  private buildAuthorizationUrl(
    clientId: string,
    redirectUri: string,
    state: string,
  ): string {
    const url = new URL('/oauth/authorize', this.baseUrl());
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('state', state);
    url.searchParams.set('scope', 'shipping-calculate cart-write orders-read');
    return url.toString();
  }

  private validateAuthorizationState(state: string): void {
    const expiresAt = this.pendingStates.get(state);
    this.pendingStates.delete(state);
    if (!expiresAt || expiresAt < Date.now()) {
      throw new BadGatewayException('Invalid Melhor Envio OAuth state');
    }
  }

  private mapQuotes(
    quotes: MelhorEnvioQuote[],
    zipCode: string,
  ): ShippingQuote[] {
    return quotes.map((quote) => ({
      method: quote.name ?? String(quote.id ?? 'UNKNOWN'),
      amount: String(quote.custom_price ?? quote.price ?? '0'),
      estimatedDays: quote.custom_delivery_time ?? quote.delivery_time ?? 0,
      destinationZipCode: zipCode.replace(/\D/g, ''),
      providerServiceId: Number(quote.service ?? quote.id),
      packages: quote.packages,
    }));
  }

  private configValue(key: keyof EnviromentVariables) {
    const result = this.config.get(key, { infer: true });
    if (!result) throw new BadGatewayException(`${key} is not configured`);
    return result;
  }

  private async requestWithToken<T>(
    request: (
      token: string,
    ) => Promise<{ ok: boolean; status: number; data: T }>,
  ) {
    let token = await this.accessToken();
    let response = await request(token);
    if (response.status === 401) {
      this.logger.warn('Melhor Envio access token rejected; refreshing token');
      token = await this.refreshAccessToken(true);
      response = await request(token);
    }
    return response;
  }

  private quotePayload(address: ShippingAddressInput) {
    const products = address.products ?? [];
    return {
      from: { postal_code: this.originPostalCode(address) },
      to: { postal_code: address.zipCode.replace(/\D/g, '') },
      products,
      ...(address.options ? { options: address.options } : {}),
      ...(address.services ? { services: address.services } : {}),
    };
  }

  private async accessToken(): Promise<string> {
    const [stored] = await this.db
      .select()
      .from(melhorEnvioTokens)
      .where(
        and(
          eq(melhorEnvioTokens.id, 1),
          gt(melhorEnvioTokens.expiresAt, new Date(Date.now() + 60_000)),
        ),
      )
      .limit(1);
    if (stored) return stored.accessToken;
    return this.refreshAccessToken();
  }

  private refreshAccessToken(force = false): Promise<string> {
    if (this.refreshPromise) return this.refreshPromise;
    this.refreshPromise = this.doRefresh(force).finally(() => {
      this.refreshPromise = undefined;
    });
    return this.refreshPromise;
  }

  private async doRefresh(force: boolean): Promise<string> {
    const [stored] = await this.db
      .select()
      .from(melhorEnvioTokens)
      .where(eq(melhorEnvioTokens.id, 1))
      .limit(1);
    if (!force && stored && stored.expiresAt > new Date(Date.now() + 60_000))
      return stored.accessToken;

    if (stored && stored.refreshExpiresAt > new Date()) {
      const response = await this.http.post<MelhorEnvioTokenResponse>(
        '/oauth/token',
        {
          body: new URLSearchParams({
            grant_type: 'refresh_token',
            client_id: this.required('MELHOR_ENVIO_CLIENT_ID'),
            client_secret: this.required('MELHOR_ENVIO_CLIENT_SECRET'),
            refresh_token: stored.refreshToken,
          }),
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        },
      );
      if (
        !response.ok ||
        !response.data.access_token ||
        !response.data.refresh_token
      ) {
        this.logger.error('Melhor Envio token refresh failed', {
          status: response.status,
          body: response.data,
        });
        throw new BadGatewayException(
          'Melhor Envio authorization expired; authorize again',
        );
      }
      await this.saveTokens(response.data);
      this.logger.log('Melhor Envio access token refreshed successfully');
      return response.data.access_token;
    }

    throw new BadGatewayException(
      'Melhor Envio authorization is required. Authorize the application through /api/v1/shipping/auth/authorize',
    );
  }

  private async exchangeAuthorizationCode(code: string): Promise<void> {
    const response = await this.http.post<MelhorEnvioTokenResponse>(
      '/oauth/token',
      {
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: this.required('MELHOR_ENVIO_CLIENT_ID'),
          client_secret: this.required('MELHOR_ENVIO_CLIENT_SECRET'),
          redirect_uri: this.required('MELHOR_ENVIO_REDIRECT_URI'),
          code,
        }),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      },
    );
    if (
      !response.ok ||
      !response.data.access_token ||
      !response.data.refresh_token
    ) {
      this.logger.error('Melhor Envio OAuth authorization failed', {
        status: response.status,
        body: response.data,
      });
      throw new BadGatewayException('Melhor Envio authorization failed');
    }
    await this.saveTokens(response.data);
  }

  private async saveTokens(data: MelhorEnvioTokenResponse) {
    const now = Date.now();
    const expiresAt = new Date(now + (data.expires_in ?? 2_592_000) * 1000);
    const refreshExpiresAt = new Date(now + 45 * 24 * 60 * 60 * 1000);
    await this.db
      .insert(melhorEnvioTokens)
      .values({
        id: 1,
        accessToken: data.access_token!,
        refreshToken: data.refresh_token!,
        expiresAt,
        refreshExpiresAt,
        updatedAt: new Date(now),
      })
      .onConflictDoUpdate({
        target: melhorEnvioTokens.id,
        set: {
          accessToken: data.access_token!,
          refreshToken: data.refresh_token!,
          expiresAt,
          refreshExpiresAt,
          updatedAt: new Date(now),
        },
      });
  }

  private originPostalCode(address: ShippingAddressInput) {
    const value =
      address.originPostalCode ??
      this.config.get('MELHOR_ENVIO_ORIGIN_POSTAL_CODE', { infer: true });
    if (!value)
      throw new BadGatewayException(
        'MELHOR_ENVIO_ORIGIN_POSTAL_CODE is not configured',
      );
    return value.replace(/\D/g, '');
  }

  private baseUrl() {
    return (
      this.config.get('MELHOR_ENVIO_BASE_URL', { infer: true }) ??
      'https://sandbox.melhorenvio.com.br'
    );
  }

  private required(
    key:
      | 'MELHOR_ENVIO_CLIENT_ID'
      | 'MELHOR_ENVIO_CLIENT_SECRET'
      | 'MELHOR_ENVIO_REDIRECT_URI',
  ) {
    const value = this.config.get(key, { infer: true });
    if (!value) throw new BadGatewayException(`${key} is not configured`);
    return value;
  }
}

@Injectable()
export class FakeShippingProvider implements ShippingProvider {
  async quote(address: ShippingAddressInput): Promise<ShippingQuote[]> {
    const zipCode = address.zipCode.replace(/\D/g, '');
    return [
      {
        method: 'STANDARD',
        amount:
          (address.state ?? '').toUpperCase() === 'SP' ? '15.00' : '25.00',
        estimatedDays: 7,
        destinationZipCode: zipCode,
      },
    ];
  }
}
