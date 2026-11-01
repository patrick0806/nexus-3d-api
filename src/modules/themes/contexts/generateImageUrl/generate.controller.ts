import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import { GenerateThemeImageUrlService } from './generate.service';
import {
  generateThemeImageUrlSchema,
  type GenerateThemeImageUrlDTO,
} from './generate.schema';
@ApiTags(API_TAGS.THEMES)
@Controller()
export class GenerateThemeImageUrlController {
  constructor(private service: GenerateThemeImageUrlService) {}
  @Can(AdminPolicy, 'manage')
  @Post(':id/generate-image-url')
  @ApiOperation({ summary: 'Generate theme image upload URL' })
  @ApiOkResponse()
  handle(
    @Param('id') id: string,
    @Body({ schema: generateThemeImageUrlSchema })
    data: GenerateThemeImageUrlDTO,
  ) {
    return this.service.execute(id, data);
  }
}
