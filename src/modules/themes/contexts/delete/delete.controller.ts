import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import { DeleteThemeService } from './delete.service';
@ApiTags(API_TAGS.THEMES)
@Controller()
export class DeleteThemeController {
  constructor(private service: DeleteThemeService) {}
  @Can(AdminPolicy, 'manage')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete theme' })
  @ApiNoContentResponse()
  async handle(@Param('id') id: string) {
    await this.service.execute(id);
  }
}
