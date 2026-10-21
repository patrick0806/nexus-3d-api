import z from 'zod';

export const updateUserSchema = z.object({
    name: z.string().min(3).max(100).optional(),
    email: z.email().optional(),
    cpf: z.string().max(14).nullable().optional(),
    birthdate: z.iso.date().nullable().optional(),
    phoneNumber: z.string().max(20).nullable().optional(),
});

export type UpdateUserDTO = z.infer<typeof updateUserSchema>;
