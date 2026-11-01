import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import { GenerateCategoryImageUrlService } from './generate.service';
import {
  generateCategoryImageUrlSchema,
  type GenerateCategoryImageUrlDTO,
} from './generate.schema';
@ApiTags(API_TAGS.CATEGORIES)
@Controller()
export class GenerateCategoryImageUrlController {
  constructor(private service: GenerateCategoryImageUrlService) {}
  @Can(AdminPolicy, 'manage')
  @Post(':id/generate-image-url')
  @ApiOperation({ summary: 'Generate category image upload URL' })
  @ApiOkResponse()
  handle(
    @Param('id') id: string,
    @Body({ schema: generateCategoryImageUrlSchema })
    data: GenerateCategoryImageUrlDTO,
  ) {
    return this.service.execute(id, data);
  }
}
