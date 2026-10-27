import { Public } from '@nestjs/authentication';
import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';
import { FindCepService } from './find.service';
import { cepParamSchema } from './find.schema';

@Public()
@ApiTags(API_TAGS.CEP)
@Controller()
export class FindCepController {
  constructor(private readonly service: FindCepService) {}

  @Get(':cep')
  @ApiOperation({ summary: 'Find an address by CEP' })
  handle(@Param('cep', { schema: cepParamSchema }) cep: string) {
    return this.service.execute(cep);
  }
}
