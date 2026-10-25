import { Public } from '@nestjs/authentication';
import { InjectDrizzle } from '@nestjs/drizzle';
import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  HealthIndicatorService,
  type HealthCheckResult,
} from '@nestjs/terminus';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { dbRelations } from '@config/database/schema/relations';

@Public()
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly healthIndicator: HealthIndicatorService,
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof dbRelations>,
  ) {}

  @Get()
  @HealthCheck()
  check(): Promise<HealthCheckResult> {
    return this.health.check([this.databaseCheck()]);
  }

  private databaseCheck() {
    return this.healthIndicator
      .check('database')
      .attempt(async () => {
        await this.db.execute(sql`SELECT 1`);
        return { message: 'Database connection is healthy' };
      })
      .withTimeout(5_000);
  }
}
