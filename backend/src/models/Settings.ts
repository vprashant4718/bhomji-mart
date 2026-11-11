import mongoose, { Document, Schema, Model } from 'mongoose';

export interface ISettings extends Document {
  storeName: string;
  storeLogo?: string;
  phone: string;
  email: string;
  address: string;
  minimumOrderValue: number;
  minOrderValue?: number;
  deliveryCharge: number;
  deliveryFee?: number;
  freeDeliveryThreshold: number;
  serviceablePincodes: string[];
  isStoreOpen: boolean;
  supportHours: string;
  openingTime?: string;
  closingTime?: string;
  isCodEnabled?: boolean;
  isRazorpayEnabled?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const settingsSchema = new Schema<ISettings>(
  {
    storeName: {
      type: String,
      required: true,
      default: 'Bhomji Mart',
      trim: true,
    },
    storeLogo: {
      type: String,
      default: 'https://res.cloudinary.com/dmhxmwlnq/image/upload/v1789971207/bhomji_mart/branding/bhomji_mart_logo.png',
      trim: true,
    },
    phone: {
      type: String,
      default: '+91 9876543210',
      trim: true,
    },
    email: {
      type: String,
      default: 'support@bhomjimart.com',
      trim: true,
    },
    address: {
      type: String,
      default: 'Bhomji Mart, Main Market, Mahapura, Ajmer Road, Jaipur, Rajasthan 302026',
      trim: true,
    },
    minimumOrderValue: {
      type: Number,
      default: 100, // ₹100 min order
      min: 0,
    },
    deliveryCharge: {
      type: Number,
      default: 25, // ₹25 standard delivery
      min: 0,
    },
    freeDeliveryThreshold: {
      type: Number,
      default: 500, // Free delivery above ₹500
      min: 0,
    },
    serviceablePincodes: {
      type: [String],
      default: ['302026'], // Strict default: Mahapura / Jaipur 302026 only
    },
    isStoreOpen: {
      type: Boolean,
      default: true,
    },
    supportHours: {
      type: String,
      default: '8:00 AM - 9:00 PM',
    },
    openingTime: {
      type: String,
      default: '07:00 AM',
    },
    closingTime: {
      type: String,
      default: '10:00 PM',
    },
    isCodEnabled: {
      type: Boolean,
      default: true,
    },
    isRazorpayEnabled: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual aliases for compatibility between admin-panel and frontend
settingsSchema.virtual('deliveryFee').get(function () {
  return this.deliveryCharge;
});
settingsSchema.virtual('minOrderValue').get(function () {
  return this.minimumOrderValue;
});

export const Settings: Model<ISettings> =
  mongoose.models.Settings || mongoose.model<ISettings>('Settings', settingsSchema);
