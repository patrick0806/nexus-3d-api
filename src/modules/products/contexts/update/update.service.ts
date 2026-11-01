import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { ProductStatus, type Product } from '@config/database/schema';
import type { dbRelations } from '@config/database/schema/relations';
import type { ProductDTO } from '@shared/dtos';
import {
  CategoryRepository,
  ProductCategoryRepository,
  ProductRepository,
  ThemeRepository,
} from '@shared/repository';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { UpdateProductDTO } from './update.schema';

@Injectable()
export class UpdateProductService {
  constructor(
    @InjectDrizzle()
    private db: NodePgDatabase<typeof dbRelations>,
    private productRepository: ProductRepository,
    private categoryRepository: CategoryRepository,
    private productCategoryRepository: ProductCategoryRepository,
    @Optional() private themeRepository?: ThemeRepository,
  ) {}

  async execute(
    productId: string,
    data: UpdateProductDTO,
  ): Promise<ProductDTO> {
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new NotFoundException(`Product with id: ${productId} not found`);
    }

    if (data.categoryIds) {
      const categories = await Promise.all(
        data.categoryIds.map((categoryId) =>
          this.categoryRepository.findById(categoryId),
        ),
      );
      if (categories.some((category) => !category)) {
        throw new BadRequestException('One or more category ids are invalid');
      }
    }
    if (
      data.themeId &&
      this.themeRepository &&
      !(await this.themeRepository.findById(data.themeId))
    ) {
      throw new BadRequestException('Invalid theme id');
    }

    const {
      categoryIds,
      themeId,
      width,
      height,
      length,
      weight,
      ...productData
    } = data;
    await this.db.transaction(async (tx) => {
      const updateData: Partial<
        Omit<Product, 'id' | 'createdAt' | 'updatedAt'>
      > = {
        ...productData,
        ...(themeId !== undefined ? { themeId } : {}),
        ...(width !== undefined ? { width: width.toFixed(2) } : {}),
        ...(height !== undefined ? { height: height.toFixed(2) } : {}),
        ...(length !== undefined ? { length: length.toFixed(2) } : {}),
        ...(weight !== undefined ? { weight: weight.toFixed(3) } : {}),
      };
      await this.productRepository.update(productId, updateData, tx);

      if (categoryIds) {
        await this.productCategoryRepository.deleteAll(productId, tx);
        for (const categoryId of categoryIds) {
          await this.productCategoryRepository.create(
            { productId, categoryId },
            tx,
          );
        }
      }
    });

    return this.productRepository.findById(productId) as Promise<ProductDTO>;
  }
}
