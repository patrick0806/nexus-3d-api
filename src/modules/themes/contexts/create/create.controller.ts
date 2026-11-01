import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import { themeSchema } from '@shared/dtos/theme.dto';
import { CreateThemeService } from './create.service';
import { createThemeSchema, type CreateThemeDTO } from './create.schema';
@ApiTags(API_TAGS.THEMES)
@Controller()
export class CreateThemeController {
  constructor(private service: CreateThemeService) {}
  @Can(AdminPolicy, 'manage')
  @Post()
  @ApiOperation({ summary: 'Create theme' })
  @ApiResponse({ status: 201, standardSchema: themeSchema })
  handle(@Body({ schema: createThemeSchema }) data: CreateThemeDTO) {
    return this.service.execute(data);
  }
}
