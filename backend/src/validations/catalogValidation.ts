import { z } from 'zod';

export const createCategorySchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Category name must be at least 2 characters').max(80),
    icon: z.string().optional(),
    image: z.string().optional(),
    description: z.string().max(500).optional(),
    aliases: z.array(z.string()).optional(),
    displayOrder: z.number().int().optional().default(0),
    isActive: z.boolean().optional().default(true),
  }),
});

export const updateCategorySchema = z.object({
  body: z.object({
    name: z.string().min(2).max(80).optional(),
    icon: z.string().optional(),
    image: z.string().optional(),
    description: z.string().max(500).optional(),
    aliases: z.array(z.string()).optional(),
    displayOrder: z.number().int().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Product name is required').max(150),
    category: z.string().min(1, 'Category ID is required'),
    brand: z.string().max(80).optional(),
    searchKeywords: z.array(z.string()).optional().default([]),
    aliases: z.array(z.string()).optional().default([]),
    images: z.array(z.string()).optional().default([]),
    description: z.string().max(2000).optional(),
    mrp: z.number().positive('MRP must be greater than 0'),
    sellingPrice: z.number().positive('Selling price must be greater than 0'),
    unit: z.string().min(1, 'Unit (e.g. 500g, 1kg, 1L) is required'),
    stockQuantity: z.number().int().min(0, 'Stock cannot be negative').default(0),
    isActive: z.boolean().optional().default(true),
    isPopular: z.boolean().optional().default(false),
    isDailyEssential: z.boolean().optional().default(false),
    isFeatured: z.boolean().optional().default(false),
  }),
});

export const updateProductSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(150).optional(),
    category: z.string().optional(),
    brand: z.string().max(80).optional(),
    searchKeywords: z.array(z.string()).optional(),
    aliases: z.array(z.string()).optional(),
    images: z.array(z.string()).optional(),
    description: z.string().max(2000).optional(),
    mrp: z.number().positive().optional(),
    sellingPrice: z.number().positive().optional(),
    unit: z.string().optional(),
    stockQuantity: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
    isPopular: z.boolean().optional(),
    isDailyEssential: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
  }),
});

export const updateStockSchema = z.object({
  body: z.object({
    stockQuantity: z.number().int().min(0, 'Stock cannot be negative'),
  }),
});
