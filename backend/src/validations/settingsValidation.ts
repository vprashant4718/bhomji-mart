import { z } from 'zod';

export const updateSettingsSchema = z.object({
  body: z.object({
    storeName: z.string().min(2).max(100).optional(),
    storeLogo: z.string().optional(),
    phone: z.string().min(8).max(20).optional(),
    email: z.string().email().optional(),
    address: z.string().min(5).max(300).optional(),
    minimumOrderValue: z.number().min(0).optional(),
    minOrderValue: z.number().min(0).optional(),
    deliveryCharge: z.number().min(0).optional(),
    deliveryFee: z.number().min(0).optional(),
    freeDeliveryThreshold: z.number().min(0).optional(),
    serviceablePincodes: z.array(z.string().regex(/^\d{6}$/)).optional(),
    isStoreOpen: z.boolean().optional(),
    supportHours: z.string().optional(),
    openingTime: z.string().optional(),
    closingTime: z.string().optional(),
    isCodEnabled: z.boolean().optional(),
    isRazorpayEnabled: z.boolean().optional(),
  }),
});
