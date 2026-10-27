import z from 'zod';

export const cepParamSchema = z.string().regex(/^\d{5}-?\d{3}$/, {
  message: 'CEP must have the format 00000-000 or 00000000',
});

export const brasilApiCepResponseSchema = z.object({
  cep: z.string(),
  state: z.string(),
  city: z.string(),
  neighborhood: z.string(),
  street: z.string(),
  service: z.string(),
});

export type BrasilApiCepResponse = z.infer<typeof brasilApiCepResponseSchema>;
