import { Module } from '@nestjs/common';
import { AdminPolicy } from '@shared/polices';
import { MetricsRepository } from '@shared/repository';
import { RevenueController } from './contexts/revenue/revenue.controller';
import { RevenueService } from './contexts/revenue/revenue.service';
import { OrdersController } from './contexts/orders/orders.controller';
import { OrdersService } from './contexts/orders/orders.service';
import { AverageTicketController } from './contexts/averageTicket/averageTicket.controller';
import { AverageTicketService } from './contexts/averageTicket/averageTicket.service';
import { NewCustomersController } from './contexts/newCustomers/newCustomers.controller';
import { NewCustomersService } from './contexts/newCustomers/newCustomers.service';
import { ConversionRateController } from './contexts/conversionRate/conversionRate.controller';
import { ConversionRateService } from './contexts/conversionRate/conversionRate.service';
import { PendingPaymentsController } from './contexts/pendingPayments/pendingPayments.controller';
import { PendingPaymentsService } from './contexts/pendingPayments/pendingPayments.service';
import { FailedPaymentRateController } from './contexts/failedPaymentRate/failedPaymentRate.controller';
import { FailedPaymentRateService } from './contexts/failedPaymentRate/failedPaymentRate.service';
import { CouponsUsedController } from './contexts/couponsUsed/couponsUsed.controller';
import { CouponsUsedService } from './contexts/couponsUsed/couponsUsed.service';
import { BestSellingProductController } from './contexts/bestSellingProduct/bestSellingProduct.controller';
import { BestSellingProductService } from './contexts/bestSellingProduct/bestSellingProduct.service';
import { TopCategoryRevenueController } from './contexts/topCategoryRevenue/topCategoryRevenue.controller';
import { TopCategoryRevenueService } from './contexts/topCategoryRevenue/topCategoryRevenue.service';

@Module({
  controllers: [
    RevenueController,
    OrdersController,
    AverageTicketController,
    NewCustomersController,
    ConversionRateController,
    PendingPaymentsController,
    FailedPaymentRateController,
    CouponsUsedController,
    BestSellingProductController,
    TopCategoryRevenueController,
  ],
  providers: [
    MetricsRepository,
    AdminPolicy,
    RevenueService,
    OrdersService,
    AverageTicketService,
    NewCustomersService,
    ConversionRateService,
    PendingPaymentsService,
    FailedPaymentRateService,
    CouponsUsedService,
    BestSellingProductService,
    TopCategoryRevenueService,
  ],
})
export class MetricsModule {}
