import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IBanner extends Document {
  title: string;
  image: string;
  imageAlt?: string;
  link?: string;
  primaryCtaText?: string;
  primaryCtaLink?: string;
  secondaryCtaText?: string;
  secondaryCtaLink?: string;
  subtitle?: string;
  badgeText?: string;
  badgeIcon?: string;
  bgGradient?: string;
  displayOrder: number;
  isActive: boolean;
  startDate?: Date;
  endDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const bannerSchema = new Schema<IBanner>(
  {
    title: {
      type: String,
      required: [true, 'Banner title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: [300, 'Subtitle cannot exceed 300 characters'],
    },
    badgeText: {
      type: String,
      trim: true,
      maxlength: [100, 'Badge text cannot exceed 100 characters'],
    },
    badgeIcon: {
      type: String,
      trim: true,
      default: 'local_offer',
    },
    image: {
      type: String,
      required: [true, 'Banner image URL is required'],
      trim: true,
    },
    imageAlt: {
      type: String,
      trim: true,
      default: 'Promotional Banner',
    },
    link: {
      type: String,
      trim: true,
      default: '/products',
    },
    primaryCtaText: {
      type: String,
      trim: true,
      default: 'Shop Now',
    },
    primaryCtaLink: {
      type: String,
      trim: true,
      default: '/products',
    },
    secondaryCtaText: {
      type: String,
      trim: true,
    },
    secondaryCtaLink: {
      type: String,
      trim: true,
    },
    bgGradient: {
      type: String,
      trim: true,
      default: 'from-primary-container via-primary to-emerald-950',
    },
    displayOrder: {
      type: Number,
      default: 0,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    startDate: {
      type: Date,
    },
    endDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

bannerSchema.index({ isActive: 1, displayOrder: 1 });

export const Banner: Model<IBanner> =
  mongoose.models.Banner || mongoose.model<IBanner>('Banner', bannerSchema);

