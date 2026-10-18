import { Body, Controller, Param, Patch } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import { UpdateTrackingService } from './updateTracking.service';
import {
  updateTrackingSchema,
  type UpdateTrackingDTO,
} from './updateTracking.schema';
@ApiTags(API_TAGS.ORDERS)
@Controller()
export class UpdateTrackingController {
  constructor(private readonly service: UpdateTrackingService) {}
  @Patch(':id/tracking')
  @Can(AdminPolicy, 'manage')
  @ApiOperation({ summary: 'Add a manual tracking code to an order' })
  handle(
    @Param('id') id: string,
    @Body({ schema: updateTrackingSchema }) data: UpdateTrackingDTO,
  ) {
    return this.service.execute(id, data);
  }
}
