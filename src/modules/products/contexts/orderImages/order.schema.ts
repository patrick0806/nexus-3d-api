import z from 'zod';

export const orderProductImagesSchema = z
  .object({
    variantId: z.uuid().optional(),
    images: z
      .array(
        z.object({
          id: z.uuid(),
          position: z.number().int().nonnegative(),
        }),
      )
      .min(1),
  })
  .superRefine((data, context) => {
    const imageIds = data.images.map((image) => image.id);
    const positions = data.images.map((image) => image.position);

    if (new Set(imageIds).size !== imageIds.length) {
      context.addIssue({
        code: 'custom',
        path: ['images'],
        message: 'Image ids must be unique',
      });
    }

    if (new Set(positions).size !== positions.length) {
      context.addIssue({
        code: 'custom',
        path: ['images'],
        message: 'Image positions must be unique',
      });
    }
  });

export type OrderProductImagesDTO = z.infer<typeof orderProductImagesSchema>;
