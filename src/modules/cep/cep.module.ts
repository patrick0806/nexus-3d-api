import { Module } from '@nestjs/common';
import { CepAddressRepository } from '@shared/repository';
import { FindCepController } from './contexts/find/find.controller';
import { FindCepService } from './contexts/find/find.service';

@Module({
  controllers: [FindCepController],
  providers: [CepAddressRepository, FindCepService],
})
export class CepModule {}
