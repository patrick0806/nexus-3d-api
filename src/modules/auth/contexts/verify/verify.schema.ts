import z from 'zod';

export const verifySchema = z.object({
  token: z.string().min(3).describe('Token recived in email for verify acount'),
});

export const verifyResponse = z.object({
  email: z.email().describe('Email verified'),
  emailVerified: z.boolean().describe('Email is verified with success flag'),
});

export type VerifyDTO = z.infer<typeof verifySchema>;
export type VerifyResponseDTO = z.infer<typeof verifyResponse>;
