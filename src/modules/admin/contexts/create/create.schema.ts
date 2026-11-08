import { z } from 'zod';

export const createAdminSchema = z.object({
  name: z.string().min(3).max(100),
  email: z.email(),
});

export type CreateAdminDto = z.infer<typeof createAdminSchema>;
