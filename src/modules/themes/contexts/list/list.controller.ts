import { Authenticate } from '@nestjs/authentication';
import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { API_TAGS } from '@shared/constants';
import { PaginatedResponseSchema } from '@shared/dtos/pagination.dto';
import { themeSchema } from '@shared/dtos/theme.dto';
import { ListThemeService } from './list.service';
import { listThemeSchema, type ListThemeDTO } from './list.schema';
@Authenticate({ optional: true })
@ApiTags(API_TAGS.THEMES)
@Controller()
export class ListThemeController {
  constructor(private service: ListThemeService) {}
  @Can.Anyone()
  @Get()
  @ApiOperation({ summary: 'List themes' })
  @ApiOkResponse({ standardSchema: PaginatedResponseSchema(themeSchema) })
  handle(@Query({ schema: listThemeSchema }) filters: ListThemeDTO) {
    return this.service.execute(filters);
  }
}
