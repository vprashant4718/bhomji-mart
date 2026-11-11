import { z } from 'zod';

export const reverseGeocodeSchema = z.object({
  body: z.object({
    latitude: z.number().min(-90, 'Invalid latitude').max(90, 'Invalid latitude'),
    longitude: z.number().min(-180, 'Invalid longitude').max(180, 'Invalid longitude'),
    accuracy: z.number().optional(),
  }),
});

export const searchLocationSchema = z.object({
  body: z.object({
    query: z.string().min(2, 'Search query must be at least 2 characters').max(100),
  }),
});

export const checkServiceabilitySchema = z.object({
  body: z.object({
    pincode: z.string().min(6, 'Pincode must be at least 6 digits').max(10),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
  }),
});

