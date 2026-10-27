import {
  BadGatewayException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CepAddressRepository } from '@shared/repository';
import {
  brasilApiCepResponseSchema,
  type BrasilApiCepResponse,
} from './find.schema';

const BRASIL_API_URL = 'https://brasilapi.com.br/api/cep/v2';
const BRASIL_API_TIMEOUT_MS = 5_000;

@Injectable()
export class FindCepService {
  private readonly logger = new Logger(FindCepService.name);

  constructor(private readonly repository: CepAddressRepository) {}

  async execute(inputCep: string): Promise<BrasilApiCepResponse> {
    const cep = inputCep.replace('-', '');
    const cached = await this.repository.findByCep(cep);

    if (cached) {
      return this.toResponse(cached);
    }

    const response = await this.fetchFromBrasilApi(cep);
    const saved = await this.repository.create(response);

    return this.toResponse(saved);
  }

  private async fetchFromBrasilApi(cep: string): Promise<BrasilApiCepResponse> {
    let response: Response;

    try {
      response = await fetch(`${BRASIL_API_URL}/${cep}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(BRASIL_API_TIMEOUT_MS),
      });
    } catch (error) {
      this.logger.warn(`Brasil API request failed for CEP ${cep}`, error);
      throw new BadGatewayException('CEP provider is unavailable');
    }

    if (response.status === 404) {
      throw new NotFoundException(`CEP ${cep} not found`);
    }

    if (!response.ok) {
      this.logger.warn(
        `Brasil API returned ${response.status} for CEP ${cep}`,
      );
      throw new BadGatewayException('CEP provider returned an error');
    }

    try {
      return brasilApiCepResponseSchema.parse(await response.json());
    } catch (error) {
      this.logger.error(`Invalid Brasil API response for CEP ${cep}`, error);
      throw new BadGatewayException('CEP provider returned an invalid response');
    }
  }

  private toResponse(address: {
    cep: string;
    state: string;
    city: string;
    neighborhood: string;
    street: string;
    service: string;
  }): BrasilApiCepResponse {
    return {
      cep: address.cep,
      state: address.state,
      city: address.city,
      neighborhood: address.neighborhood,
      street: address.street,
      service: address.service,
    };
  }
}
