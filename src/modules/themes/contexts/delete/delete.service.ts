import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ThemeRepository } from '@shared/repository';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { dbRelations } from '@config/database/schema/relations';
import { products } from '@config/database/schema/product';
import { count, eq } from 'drizzle-orm';

@Injectable()
export class DeleteThemeService {
  constructor(
    private repository: ThemeRepository,
    @InjectDrizzle() private db: NodePgDatabase<typeof dbRelations>,
  ) {}
  async execute(id: string) {
    if (!(await this.repository.findById(id)))
      throw new NotFoundException(`Theme with id: ${id} not found`);
    const [result] = await this.db
      .select({ value: count() })
      .from(products)
      .where(eq(products.themeId, id));
    if (Number(result?.value ?? 0) > 0)
      throw new ConflictException(
        'Theme cannot be deleted while it is associated with products',
      );
    await this.repository.delete(id);
  }
}
