import { Injectable } from '@nestjs/common';
import { MetricsRepository } from '@shared/repository';
import type { PeriodDTO } from '../../metrics.schema';
@Injectable()
export class BestSellingProductService {
  constructor(private readonly repository: MetricsRepository) {}
  execute({ days }: PeriodDTO) {
    return this.repository.bestSellingProduct(days);
  }
}
