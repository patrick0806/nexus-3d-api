
import { z } from 'zod';

export const signUpSchema = z.object({
    name: z.string().min(3).max(100),
    email: z.email(),
    password: z.string().min(8).max(100),
});
export type SignUpDto = z.infer<typeof signUpSchema>;
