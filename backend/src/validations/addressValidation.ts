import { z } from 'zod';

export const addressSchema = z.object({
  body: z.object({
    recipientName: z.string().min(2, 'Recipient name is required').max(100),
    phone: z.string().min(10, 'Valid contact phone is required'),
    streetAddress: z.string().min(5, 'Street address is required').max(300),
    landmark: z.string().max(100).optional(),
    pincode: z.string().regex(/^\d{6}$/, 'Pincode must be a 6-digit number'),
    city: z.string().min(2).max(100).default('Local City'),
    state: z.string().min(2).max(100).default('Rajasthan'),
    label: z.enum(['Home', 'Work', 'Other']).optional().default('Home'),
    isDefault: z.boolean().optional().default(false),
  }),
});
