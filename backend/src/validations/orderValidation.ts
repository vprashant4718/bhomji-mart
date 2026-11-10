import { z } from 'zod';

export const pincodeSchema = z.object({
  body: z.object({
    pincode: z.string().regex(/^\d{6}$/, 'Pincode must be a 6-digit number'),
  }),
});

export const cartItemSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
});

export const checkoutSummarySchema = z.object({
  body: z.object({
    items: z.array(cartItemSchema).min(1, 'At least one item is required in cart'),
    pincode: z.string().regex(/^\d{6}$/, 'Pincode must be a 6-digit number').optional(),
  }),
});

export const createOrderSchema = z.object({
  body: z.object({
    items: z.array(cartItemSchema).min(1, 'At least one item is required to place an order'),
    addressId: z.string().optional(),
    shippingAddress: z
      .object({
        recipientName: z.string().min(2),
        phone: z.string().min(10),
        streetAddress: z.string().min(5),
        landmark: z.string().optional(),
        pincode: z.string().regex(/^\d{6}$/),
        city: z.string().default('Local City'),
        state: z.string().default('Rajasthan'),
      })
      .optional(),
    paymentMethod: z.enum(['COD', 'ONLINE']),
    notes: z.string().max(500).optional(),
  }),
});

export const updateOrderStatusSchema = z.object({
  body: z.object({
    orderStatus: z.enum([
      'Pending',
      'Confirmed',
      'Preparing',
      'Out for Delivery',
      'Delivered',
      'Cancelled',
    ]),
    cancelReason: z.string().max(200).optional(),
  }),
});
