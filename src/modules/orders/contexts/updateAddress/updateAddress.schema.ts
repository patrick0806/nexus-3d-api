import {
  shippingAddressSchema,
  type ShippingAddressDTO,
} from '../checkout/checkout.schema';

export const updateOrderAddressSchema = shippingAddressSchema;
export type UpdateOrderAddressDTO = ShippingAddressDTO;
