import { z } from 'zod';

export const createBannerSchema = z.object({
  body: z.object({
    title: z.string().min(2, 'Banner title is required').max(120),
    subtitle: z.string().max(300).optional(),
    badgeText: z.string().max(100).optional(),
    badgeIcon: z.string().optional(),
    image: z.string().min(1, 'Banner image URL is required'),
    imageAlt: z.string().optional(),
    link: z.string().optional(),
    primaryCtaText: z.string().optional(),
    primaryCtaLink: z.string().optional(),
    secondaryCtaText: z.string().optional(),
    secondaryCtaLink: z.string().optional(),
    bgGradient: z.string().optional(),
    displayOrder: z.number().int().optional().default(0),
    isActive: z.boolean().optional().default(true),
    startDate: z.string().datetime().optional().nullable(),
    endDate: z.string().datetime().optional().nullable(),
  }),
});

export const updateBannerSchema = z.object({
  body: z.object({
    title: z.string().min(2).max(120).optional(),
    subtitle: z.string().max(300).optional(),
    badgeText: z.string().max(100).optional(),
    badgeIcon: z.string().optional(),
    image: z.string().min(1).optional(),
    imageAlt: z.string().optional(),
    link: z.string().optional(),
    primaryCtaText: z.string().optional(),
    primaryCtaLink: z.string().optional(),
    secondaryCtaText: z.string().optional(),
    secondaryCtaLink: z.string().optional(),
    bgGradient: z.string().optional(),
    displayOrder: z.number().int().optional(),
    isActive: z.boolean().optional(),
    startDate: z.string().datetime().optional().nullable(),
    endDate: z.string().datetime().optional().nullable(),
  }),
});

