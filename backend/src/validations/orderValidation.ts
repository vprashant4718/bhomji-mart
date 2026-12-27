import { z } from 'zod';

export const pincodeSchema = z.object({
  body: z.object({
    pincode: z.string().regex(/^\d{6}$/, 'Pincode must be a 6-digit number'),
  }),
});

export const cartItemSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z.number().int('Quantity must be a whole number').min(1, 'Quantity must be at least 1').max(99, 'Maximum quantity per item is 99'),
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

export const createPaymentOrderSchema = z.object({
  body: z
    .object({
      orderId: z.string().min(1).optional(),
      items: z.array(cartItemSchema).min(1).optional(),
      addressId: z.string().optional(),
      shippingAddress: z
        .object({
          recipientName: z.string().min(2),
          phone: z.string().min(10),
          streetAddress: z.string().min(5),
          landmark: z.string().optional(),
          pincode: z.string().regex(/^\d{6}$/),
          city: z.string().default('Jaipur'),
          state: z.string().default('Rajasthan'),
        })
        .optional(),
      notes: z.string().max(500).optional(),
      couponCode: z.string().max(50).optional(),
    })
    .refine((data) => Boolean(data.orderId) || (Array.isArray(data.items) && data.items.length > 0), {
      message: 'Either orderId or at least one cart item must be provided.',
    }),
});

export const verifyPaymentSchema = z.object({
  body: z.object({
    orderId: z.string().min(1, 'Order ID is required'),
    razorpay_order_id: z.string().min(1).optional(),
    razorpayOrderId: z.string().min(1).optional(),
    razorpay_payment_id: z.string().min(1).optional(),
    razorpayPaymentId: z.string().min(1).optional(),
    razorpay_signature: z.string().min(1).optional(),
    razorpaySignature: z.string().min(1).optional(),
  }),
});

export const markPaymentFailedSchema = z.object({
  body: z.object({
    orderId: z.string().min(1, 'Order ID is required'),
    razorpayPaymentId: z.string().max(100).optional(),
    reason: z.string().max(300).optional(),
  }),
});
