import { AuthenticationContext } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { UserRole } from '@config/database/schema';
import type { ProductDTO } from '@shared/dtos/product.dto';
import type { PaginatedResponse } from '@shared/dtos/pagination.dto';
import { ProductRepository } from '@shared/repository';
import type { ListProductRequestDTO } from './list.schema';

@Injectable()
export class ListProductService {
    constructor(
        private repository: ProductRepository,
        private authContext: AuthenticationContext,
    ) { }

    async execute({ page, pageSize, name, status, categoryId }: ListProductRequestDTO): Promise<PaginatedResponse<ProductDTO>> {
        const isAdmin = this.authContext?.user?.role === UserRole.ADMIN;
        if (!isAdmin) {
            status = 'ACTIVE';
        }

        return this.repository.list(
            { page, pageSize },
            { name, status, categoryId },
            isAdmin ? undefined : 'ACTIVE',
        );
    }
}
