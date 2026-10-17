import { Body, Controller, Logger, Post } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { API_TAGS } from "@shared/constants";
import { CreateProductService } from "./create.service";
import { productSchema } from "@shared/dtos";
import { createProductSchema, type CreateProductDTO } from "./create.schema";
import { CurrentUser } from "@nestjs/authentication";
import type { AuthUser } from "@modules/auth/auth-types";
import { Can } from "@nestjs/authorization";
import { AdminPolicy } from "@shared/polices";

@ApiTags(API_TAGS.PRODUCTS)
@Controller()
export class CreateProductController {
    private logger = new Logger('Create Product Context');
    constructor(private service: CreateProductService) { }

    @ApiOperation({ summary: 'Create Product', description: 'Route to admin create a new Product' })
    @ApiResponse({ status: 201, standardSchema: productSchema })
    @Can(AdminPolicy, 'manage')
    @Post()
    async handle(
        @Body({ schema: createProductSchema }) data: CreateProductDTO,
        @CurrentUser() user: AuthUser
    ) {
        const product = await this.service.execute(data);
        this.logger.log(`Product ${product.name} created with success by ${user.email}`)
        return product;
    }
}