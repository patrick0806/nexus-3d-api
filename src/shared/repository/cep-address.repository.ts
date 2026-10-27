import {
  cepAddresses,
  type CepAddress,
  type NewCepAddress,
} from '@config/database/schema/cep';
import { InjectDrizzle } from '@nestjs/drizzle';
import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { dbRelations } from '@config/database/schema/relations';

@Injectable()
export class CepAddressRepository {
  constructor(
    @InjectDrizzle()
    private readonly db: NodePgDatabase<typeof dbRelations>,
  ) {}

  async findByCep(cep: string): Promise<CepAddress | undefined> {
    const [address] = await this.db
      .select()
      .from(cepAddresses)
      .where(eq(cepAddresses.cep, cep));

    return address;
  }

  async create(address: NewCepAddress): Promise<CepAddress> {
    const [saved] = await this.db
      .insert(cepAddresses)
      .values(address)
      .onConflictDoNothing({ target: cepAddresses.cep })
      .returning();

    return saved ?? (await this.findByCep(address.cep))!;
  }
}
