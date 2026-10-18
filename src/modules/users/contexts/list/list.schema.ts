import { UserRole } from "@config/database/schema";
import z from "zod";

export const listSchemaDTO = z.object({
    page: z.coerce.number().min(1).default(1).describe('Page to search'),
    pageSize: z.coerce.number().min(1).default(10).describe('Page size'),
    name: z.string().optional(),
    role: z.enum([UserRole.ADMIN, UserRole.USER]).optional(),
    isActive: z.boolean().optional(),
});

export type ListUserDTO = z.infer<typeof listSchemaDTO>;