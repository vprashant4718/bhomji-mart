import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export type PromotionType = 'CAMPAIGN' | 'COUPON';
export type DiscountType = 'percentage' | 'flat';
export type TargetType = 'CATEGORY' | 'PRODUCT' | 'ALL';

export interface IPromotion extends Document {
  title: string;
  description?: string;
  type: PromotionType;
  code?: string; // Uppercase, unique if COUPON
  discountType: DiscountType;
  discountValue: number; // e.g. 20 for 20%, or 50 for ₹50
  maxDiscountAmount?: number; // Cap for percentage discounts (e.g. max ₹100 off)
  minOrderValue?: number; // Minimum order value required
  targetType: TargetType;
  targetCategories: Types.ObjectId[];
  targetProducts: Types.ObjectId[];
  badgeText: string; // e.g. '⚡ FLASH DEAL', '🔥 SUPER SAVER', '🌿 WEEKEND SPECIAL'
  badgeColor?: string; // Hex color or CSS token
  startDate: Date;
  endDate?: Date;
  usageLimit?: number; // Max total redemptions for coupon
  usedCount: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const promotionSchema = new Schema<IPromotion>(
  {
    title: {
      type: String,
      required: [true, 'Promotion title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    type: {
      type: String,
      enum: ['CAMPAIGN', 'COUPON'],
      default: 'CAMPAIGN',
      index: true,
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      sparse: true,
      index: true,
    },
    discountType: {
      type: String,
      enum: ['percentage', 'flat'],
      required: [true, 'Discount type is required'],
    },
    discountValue: {
      type: Number,
      required: [true, 'Discount value is required'],
      min: [1, 'Discount value must be at least 1'],
    },
    maxDiscountAmount: {
      type: Number,
      min: [0, 'Max discount amount cannot be negative'],
    },
    minOrderValue: {
      type: Number,
      default: 0,
      min: [0, 'Minimum order value cannot be negative'],
    },
    targetType: {
      type: String,
      enum: ['CATEGORY', 'PRODUCT', 'ALL'],
      default: 'CATEGORY',
    },
    targetCategories: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Category',
      },
    ],
    targetProducts: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Product',
      },
    ],
    badgeText: {
      type: String,
      trim: true,
      default: '⚡ FLASH DEAL',
      maxlength: [40, 'Badge text cannot exceed 40 characters'],
    },
    badgeColor: {
      type: String,
      default: '#14532d',
    },
    startDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    endDate: {
      type: Date,
      index: true,
    },
    usageLimit: {
      type: Number,
      min: [1, 'Usage limit must be at least 1'],
    },
    usedCount: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for querying active campaigns efficiently
promotionSchema.index({ type: 1, isActive: 1, startDate: 1, endDate: 1 });

export const Promotion: Model<IPromotion> = mongoose.model<IPromotion>(
  'Promotion',
  promotionSchema
);
