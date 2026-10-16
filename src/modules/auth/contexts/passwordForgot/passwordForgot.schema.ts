import z from "zod";

export const emailSchema = z.object({
    email: z.email(),
});
export type EmailDto = z.infer<typeof emailSchema>;