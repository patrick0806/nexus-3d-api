import z from 'zod';

export const userSchema = z
  .object({
    id: z.uuid().describe('User identifier.'),
    name: z.string().describe("User's full name."),
    email: z.email().describe("User's email address."),
    cpf: z.string().nullable().describe("User's CPF."),
    birthdate: z.iso.date().nullable().describe("User's date of birth."),
    phoneNumber: z.string().nullable().describe("User's phone number."),
    role: z.literal('USER').describe("User's role."),
    isActive: z.boolean().describe('Whether the user is active.'),
    createdAt: z.iso.datetime().describe('User creation timestamp.'),
    updatedAt: z.iso.datetime().describe('User update timestamp.'),
  })
  .describe('User details without sensitive authentication data.');

export type UserDTO = z.infer<typeof userSchema>;
