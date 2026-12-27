import { z } from 'zod';

const promotionBodySchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters').max(120),
  description: z.string().max(500).optional(),
  type: z.enum(['CAMPAIGN', 'COUPON']).default('CAMPAIGN'),
  code: z.string().max(40).optional(),
  discountType: z.enum(['percentage', 'flat']),
  discountValue: z.coerce.number().positive('Discount value must be greater than 0'),
  maxDiscountAmount: z.coerce.number().nonnegative().optional().nullable(),
  minOrderValue: z.coerce.number().nonnegative().optional(),
  targetType: z.enum(['ALL', 'CATEGORY', 'PRODUCT']).optional(),
  targetCategories: z.array(z.string()).optional(),
  targetProducts: z.array(z.string()).optional(),
  badgeText: z.string().max(50).optional(),
  badgeColor: z.string().max(30).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional().nullable(),
  usageLimit: z.coerce.number().int().positive().optional().nullable(),
  isActive: z.boolean().optional(),
});

export const createPromotionSchema = z.object({
  body: promotionBodySchema,
});

export const updatePromotionSchema = z.object({
  body: promotionBodySchema.partial(),
});
