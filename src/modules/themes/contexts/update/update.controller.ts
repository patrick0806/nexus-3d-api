import { Body, Controller, Param, Patch } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import { themeSchema } from '@shared/dtos/theme.dto';
import { UpdateThemeService } from './update.service';
import { updateThemeSchema, type UpdateThemeDTO } from './update.schema';
@ApiTags(API_TAGS.THEMES)
@Controller()
export class UpdateThemeController {
  constructor(private service: UpdateThemeService) {}
  @Can(AdminPolicy, 'manage')
  @Patch(':id')
  @ApiOperation({ summary: 'Update theme' })
  @ApiOkResponse({ standardSchema: themeSchema })
  handle(
    @Param('id') id: string,
    @Body({ schema: updateThemeSchema }) data: UpdateThemeDTO,
  ) {
    return this.service.execute(id, data);
  }
}
