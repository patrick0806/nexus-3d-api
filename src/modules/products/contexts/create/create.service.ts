import {
  BadRequestException,
  ConflictException,
  Injectable,
  Optional,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  CategoryRepository,
  ProductCategoryRepository,
  ProductRepository,
  ProductVariantRepository,
  ThemeRepository,
} from '@shared/repository';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { CreateProductDTO } from './create.schema';
import type { ProductDTO } from '@shared/dtos';
import { slugfy } from '@shared/utils';
import { ProductStatus } from '@config/database/schema';
import type { dbRelations } from '@config/database/schema/relations';
import { randomUUID } from 'node:crypto';

@Injectable()
export class CreateProductService {
  constructor(
    @InjectDrizzle()
    private db: NodePgDatabase<typeof dbRelations>,
    private productRepository: ProductRepository,
    private variantRepository: ProductVariantRepository,
    private categoryRepository: CategoryRepository,
    private pcRepository: ProductCategoryRepository,
    @Optional() private themeRepository?: ThemeRepository,
  ) {}

  async execute(data: CreateProductDTO): Promise<ProductDTO> {
    const attributes = data.attributes ?? {};
    const slug = slugfy(data.name);
    await this.ensureProductCanBeCreated(slug, data.categoryId, data.themeId);
    const { productSku, variantSku } = await this.generateUniqueSkus(
      data.name,
      attributes,
      1,
    );
    const createdId = await this.createProductAggregate(
      data,
      slug,
      attributes,
      productSku,
      variantSku,
    );
    return this.productRepository.findById(createdId);
  }

  private async ensureProductCanBeCreated(
    slug: string,
    categoryId: string,
    themeId?: string | null,
  ): Promise<void> {
    if (await this.productRepository.findBySlug(slug)) {
      throw new ConflictException(`Product with this ${slug} already exists`);
    }
    if (!(await this.categoryRepository.findById(categoryId))) {
      throw new BadRequestException('Invalid category id');
    }
    if (
      themeId &&
      this.themeRepository &&
      !(await this.themeRepository.findById(themeId))
    ) {
      throw new BadRequestException('Invalid theme id');
    }
  }

  private async createProductAggregate(
    data: CreateProductDTO,
    slug: string,
    attributes: Record<string, string>,
    productSku: string,
    variantSku: string,
  ): Promise<string> {
    let createdId = '';
    await this.db.transaction(async (tx) => {
      const product = await this.productRepository.create(
        this.productData(data, slug, productSku),
        tx,
      );
      createdId = product.id;
      await this.pcRepository.create(
        { productId: product.id, categoryId: data.categoryId },
        tx,
      );
      await this.variantRepository.create(
        this.variantData(data, attributes, product.id, variantSku),
        tx,
      );
    });
    return createdId;
  }

  private productData(data: CreateProductDTO, slug: string, sku: string) {
    return {
      name: data.name,
      slug,
      status: data.status || ProductStatus.ARCHIVED,
      width: (data.width ?? 10).toFixed(2),
      height: (data.height ?? 10).toFixed(2),
      length: (data.length ?? 10).toFixed(2),
      weight: (data.weight ?? 1).toFixed(3),
      description: data.description,
      sku,
      themeId: data.themeId ?? null,
    };
  }

  private variantData(
    data: CreateProductDTO,
    attributes: Record<string, string>,
    productId: string,
    sku: string,
  ) {
    return {
      name: data.name,
      status: data.status || ProductStatus.ARCHIVED,
      description: data.description,
      sku,
      productId,
      price: data.price.toFixed(2),
      stock: data.stock,
      discount: data.discount as unknown as string,
      ...(data.discountType !== undefined
        ? { discountType: data.discountType }
        : {}),
      attributes,
    };
  }

  private async generateUniqueSkus(
    productName: string,
    attributes: Record<string, string>,
    variationNumber: number,
  ): Promise<{ productSku: string; variantSku: string }> {
    const productPrefix =
      slugfy(productName)
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .toUpperCase() || 'PRODUCT';

    for (let attempt = 1; attempt <= 3; attempt++) {
      const productSku = `${productPrefix}-${randomUUID().slice(0, 8).toUpperCase()}${attempt > 1 ? `-${attempt}` : ''}`;
      const variantSku = this.buildVariantSku(
        productSku,
        attributes,
        variationNumber,
      );

      const [productExists, variantExists] = await Promise.all([
        this.productRepository.findBySku(productSku),
        this.variantRepository.findBySku(productSku),
      ]);
      const [variantProductExists, variantSkuExists] = await Promise.all([
        this.productRepository.findBySku(variantSku),
        this.variantRepository.findBySku(variantSku),
      ]);

      if (
        !productExists &&
        !variantExists &&
        !variantProductExists &&
        !variantSkuExists
      ) {
        return { productSku, variantSku };
      }
    }

    throw new ConflictException(
      'Could not generate unique product SKU after 3 attempts',
    );
  }

  private buildVariantSku(
    productSku: string,
    attributes: Record<string, string>,
    variationNumber: number,
  ): string {
    const attributeParts = Object.entries(attributes)
      .sort(([firstKey], [secondKey]) => firstKey.localeCompare(secondKey))
      .flatMap(([key, value]) => [key, value])
      .map((part) =>
        slugfy(part)
          .replace(/[^a-zA-Z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .toUpperCase(),
      )
      .filter(Boolean);

    return attributeParts.length > 0
      ? `${productSku}-${attributeParts.join('-')}`
      : `${productSku}-${variationNumber}`;
  }
}
