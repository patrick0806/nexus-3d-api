import { Body, Controller, Param, Post } from "@nestjs/common";
import { ApiCreatedResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { API_TAGS } from "@shared/constants";
import { CreateUploadUrlService } from "./createUplodUrl.service";
import { createUploadUrlschema, generatedProductUplaodUrlSchema, type CreateUploadUrlDTO } from "./createUploadUrl.schema";
import { Can } from "@nestjs/authorization";
import { AdminPolicy } from "@shared/polices";

@ApiTags(API_TAGS.PRODUCTS)
@Controller()
export class CreateUploadUrlController {
    constructor(private service: CreateUploadUrlService) { }

    @ApiOperation({ summary: 'Generate URL to upload image' })
    @ApiCreatedResponse({ standardSchema: generatedProductUplaodUrlSchema })
    @Can(AdminPolicy, 'manage')
    @Post('generate-image-url')
    async handle(@Body({ schema: createUploadUrlschema }) data: CreateUploadUrlDTO) {
        const url = await this.service.execute(data);
        return url;
    }
}