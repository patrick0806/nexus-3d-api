import { Injectable } from '@nestjs/common';
import { MetricsRepository } from '@shared/repository';
import type { PeriodDTO } from '../../metrics.schema';
@Injectable()
export class FailedPaymentRateService {
  constructor(private readonly repository: MetricsRepository) {}
  execute({ days }: PeriodDTO) {
    return this.repository.failedPaymentRate(days);
  }
}
