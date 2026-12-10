import { z } from 'zod';

export const addressSchema = z.object({
  body: z.object({
    recipientName: z.string().min(2, 'Recipient name is required').max(100),
    phone: z.string().min(10, 'Valid contact phone is required'),
    streetAddress: z.string().min(3, 'Street address is required').max(300),
    houseNo: z.string().max(100).optional(),
    building: z.string().max(150).optional(),
    locality: z.string().max(150).optional(),
    landmark: z.string().max(100).optional(),
    formattedAddress: z.string().max(500).optional(),
    pincode: z.string().regex(/^\d{6}$/, 'Pincode must be a 6-digit number'),
    city: z.string().min(2).max(100).default('Jaipur'),
    state: z.string().min(2).max(100).default('Rajasthan'),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    accuracy: z.number().optional(),
    label: z.enum(['Home', 'Work', 'Other']).optional().default('Home'),
    isDefault: z.boolean().optional().default(false),
    isConfirmed: z.boolean().optional().default(true),
    deliveryInstructions: z.string().max(300).optional(),
  }),
});
