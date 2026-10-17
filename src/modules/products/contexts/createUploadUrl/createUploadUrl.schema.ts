import z from "zod";

export const createUploadUrlschema = z.object({
    productId: z.uuid().describe('product owner of the image '),
    fileName: z.string().min(3).max(100).describe('File name'),
    contentType: z.enum([
        'image/jpeg',
        'image/png',
        'image/webp',
    ]).describe('accpted content types'),
    variantId: z.string().optional().describe('Variant image owner')
})

export const createMultipleUploadUrlSchema = z.array(createUploadUrlschema);

export type CreateUploadUrlDTO = z.infer<typeof createUploadUrlschema>;
export type CreteMultipleUploadUrlSchema = z.infer<typeof createMultipleUploadUrlSchema>

export const generatedProductUplaodUrlSchema = z.object({
    key: z.string(),
    uploadUrl: z.string(),
    expiresIn: z.number(),
    fileUrl: z.string()
})


export type GeneratedUrlsDTO = z.infer<typeof generatedProductUplaodUrlSchema>;