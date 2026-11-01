import { Authenticate } from '@nestjs/authentication';
import { Controller, Get, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { API_TAGS } from '@shared/constants';
import { themeSchema } from '@shared/dtos/theme.dto';
import { FindThemeBySlugService } from './findBySlug.service';
@Authenticate({ optional: true })
@ApiTags(API_TAGS.THEMES)
@Controller()
export class FindThemeBySlugController {
  constructor(private service: FindThemeBySlugService) {}
  @Can.Anyone()
  @Get(':slug')
  @ApiOperation({ summary: 'Find theme by slug' })
  @ApiOkResponse({ standardSchema: themeSchema })
  handle(@Param('slug') slug: string) {
    return this.service.execute(slug);
  }
}
