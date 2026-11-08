import { z } from 'zod';

export const mfaCodeSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'The OTP code must contain 6 digits'),
});

export const recoveryCodeSchema = z.object({
  recoveryCode: z.string().min(10),
});

export type MfaCodeDto = z.infer<typeof mfaCodeSchema>;
export type RecoveryCodeDto = z.infer<typeof recoveryCodeSchema>;
