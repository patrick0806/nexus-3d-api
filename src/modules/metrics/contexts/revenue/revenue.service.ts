import { Injectable } from '@nestjs/common';
import { MetricsRepository } from '@shared/repository';

@Injectable()
export class RevenueService {
  constructor(private readonly repository: MetricsRepository) {}
  execute() {
    return Promise.all([
      this.repository.revenue(7),
      this.repository.revenue(30),
    ]).then(([last7Days, last30Days]) => ({ last7Days, last30Days }));
  }
}
