import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import { EnvProviderService, ImageProviderService } from "@shared/providers";
import { ProductImageRepository, ProductRepository, ProductVariantRepository } from "@shared/repository";
import type { CreateUploadUrlDTO, GeneratedUrlsDTO } from "./createUploadUrl.schema";
import { EnviromentStage } from "@shared/interfaces";
import { randomUUID } from "node:crypto";

@Injectable()
export class CreateUploadUrlService {
    constructor(
        private imageProvider: ImageProviderService,
        private imageRepository: ProductImageRepository,
        private productRepository: ProductRepository,
        private env: EnvProviderService,
    ) { }

    async execute({ productId, fileName, contentType, variantId }: CreateUploadUrlDTO): Promise<GeneratedUrlsDTO> {
        const product = await this.productRepository.findById(productId);
        if (!product) {
            throw new BadRequestException('You are trying create a url for a non existent product')
        }

        if (variantId) {
            const hasVariant = product.variants.some(v => v.id === variantId);
            if (!hasVariant) {
                throw new BadRequestException('Invalid variat for this product')
            }
        }

        const key = this.buildImageKey(fileName, product.id);
        const keyAlreadyInUse = await this.imageRepository.findByKey(key);
        if (keyAlreadyInUse) {
            throw new ConflictException(`Already exist a register for this file ${fileName}`)
        }

        const url = await this.imageProvider.createUploadUrl({ key, contentType })
        return {
            fileUrl: url.fileUrl,
            expiresIn: url.expiresIn,
            key: url.key,
            uploadUrl: url.uploadUrl
        };
    }

    private buildImageKey(fileName: string, productId: string): string {
        const environmentFolder = this.env.getEnv() === EnviromentStage.PRODUCTION ? 'PROD' : 'DEV';
        const normalizedFileName = fileName
            .normalize('NFKD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-zA-Z0-9._-]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^[-.]+|[-.]+$/g, '')
            .toLowerCase();
        const safeFileName = normalizedFileName || 'image';

        return `${environmentFolder}/images/${productId}/${randomUUID()}-${safeFileName}`;
    }
}