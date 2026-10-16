import z from "zod";

export const resetPasswordSchema = z.object({
    token: z.string(),
    password: z.string().min(12).max(128),
});
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;