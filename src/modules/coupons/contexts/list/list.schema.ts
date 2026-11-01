import { PaginationSchema } from '@shared/dtos/pagination.dto';
import z from 'zod';

export const listCouponsSchema = PaginationSchema;

export type ListCouponsDTO = z.infer<typeof listCouponsSchema>;
